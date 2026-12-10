import {
  readInventory,
  transactInventory,
  type InventoryResult,
  type InventoryState,
} from "./inventory.ts";
import {
  decodeLifeFoodBasketV2OrderId,
  parseLifeFoodBasketV2Quote,
  type LifeFoodBasketV2Line,
  type LifeFoodBasketV2Quote,
} from "./life-food-basket-v2.ts";
import {
  lifeFoodStartingStock,
  lifeFoodStockId,
} from "./life-food-purchase.ts";

const stocks = Object.freeze({
  banana: Object.freeze({
    code: "b",
    id: lifeFoodStockId,
    count: lifeFoodStartingStock,
  }),
  tomato: Object.freeze({
    code: "t",
    id: "j01-food-v2-stock-sun-tomato",
    count: 12,
  }),
  rice: Object.freeze({
    code: "g",
    id: "j01-food-v2-stock-sun-rice",
    count: 40,
  }),
} as const);

export type LifeFoodReceiptV2 = LifeFoodBasketV2Quote &
  Readonly<{ afterFen: number }>;

export type LifeFoodPurchaseV2Result =
  | { ok: true; state: InventoryState; receipt: LifeFoodReceiptV2 }
  | {
      ok: false;
      reason:
        | Extract<InventoryResult, { ok: false }>["reason"]
        | "changed"
        | "out-of-stock";
    };

function lifeFinance(inventory: unknown) {
  const state = readInventory(inventory, "beijing");
  return state?.openingFen === 0 ? state : undefined;
}

function lineMove(quote: LifeFoodBasketV2Quote, line: LifeFoodBasketV2Line) {
  return `${quote.orderId}-move-${stocks[line.item].code}`;
}

/** All selected stock markers must precede the sole debit. New grants and
 * zero-fen moves must be the exact contiguous sequence after quote revision.
 * Later spending/consumption does not affect historical receipts.
 */
function matchingReceipt(state: InventoryState, quote: LifeFoodBasketV2Quote) {
  const revision = quote.expectedRevision;
  const orderAt = state.applied.indexOf(quote.orderId);
  if (orderAt <= revision) return;
  const initialGrants: string[] = [];
  const zeroFen = new Set<string>();
  const moves = quote.lines.map((line) => lineMove(quote, line));
  for (const { item } of quote.lines) {
    const marker = stocks[item].id;
    const at = state.applied.indexOf(marker);
    if (at < 0 || at >= orderAt) return;
    if (at >= revision) initialGrants.push(marker);
    zeroFen.add(marker);
  }
  for (const move of moves) zeroFen.add(move);
  const sequence = [...initialGrants, ...moves];
  if (
    orderAt !== revision + sequence.length ||
    sequence.some((id, i) => state.applied[revision + i] !== id) ||
    state.wallet.some(({ id }) => zeroFen.has(id))
  )
    return;
  const debit = state.wallet.find(({ id }) => id === quote.orderId);
  if (!debit || debit.deltaFen !== -quote.totalFen) return;
  return Object.freeze({ ...quote, afterFen: debit.afterFen });
}

export function readLifeFoodReceiptV2(
  context: unknown,
  inventory: unknown,
  orderId: unknown,
): LifeFoodReceiptV2 | undefined {
  const quote = decodeLifeFoodBasketV2OrderId(context, orderId);
  const state = quote && lifeFinance(inventory);
  if (!quote || !state) return;
  return matchingReceipt(state, quote);
}

/** Quotes and atomic candidates are pure. Persist only the final success
 * under the existing Life wallet lock, never a provisional grant or move.
 */
export function confirmLifeFoodPurchaseV2(
  context: unknown,
  inventory: unknown,
  input: unknown,
): LifeFoodPurchaseV2Result {
  const quote = parseLifeFoodBasketV2Quote(context, input);
  const state = quote && lifeFinance(inventory);
  if (!quote || !state) return { ok: false, reason: "invalid" };
  if (state.applied.includes(quote.orderId))
    return { ok: false, reason: "duplicate" };
  if (state.applied.length !== quote.expectedRevision)
    return { ok: false, reason: "changed" };

  const initial = [];
  for (const line of quote.lines) {
    const preset = stocks[line.item];
    const started = state.applied.includes(preset.id);
    const existing = state.lines.find(
      (entry) =>
        entry.kind === "stack" &&
        entry.item === line.item &&
        entry.owner === quote.merchant,
    );
    if (!started && existing) return { ok: false, reason: "invalid" };
    const available = started
      ? existing?.kind === "stack"
        ? existing.count
        : 0
      : preset.count;
    if (line.quantity > available) return { ok: false, reason: "out-of-stock" };
    if (!started) initial.push({ ...preset, item: line.item });
  }
  if (state.fen < quote.totalFen) return { ok: false, reason: "balance" };

  let candidate = state;
  for (const stock of initial) {
    const grant = transactInventory(candidate, {
      id: stock.id,
      type: "grant",
      line: {
        kind: "stack",
        item: stock.item,
        owner: quote.merchant,
        count: stock.count,
      },
    });
    if (!grant.ok) return grant;
    candidate = grant.state;
  }
  for (const line of quote.lines) {
    const move = transactInventory(candidate, {
      id: lineMove(quote, line),
      type: "move",
      from: quote.merchant,
      to: "player",
      item: { kind: "stack", item: line.item, count: line.quantity },
    });
    if (!move.ok) return move;
    candidate = move.state;
  }
  const debit = transactInventory(candidate, {
    id: quote.orderId,
    type: "debit",
    fen: quote.totalFen,
  });
  if (!debit.ok) return debit;
  const receipt = matchingReceipt(debit.state, quote);
  return receipt
    ? { ok: true, state: debit.state, receipt }
    : { ok: false, reason: "invalid" };
}

import {
  readInventory,
  transactInventory,
  type InventoryResult,
  type InventoryState,
} from "./inventory.ts";
import {
  decodeLifeFoodBasketV2OrderId,
  parseLifeFoodBasketV2Quote,
  type LifeFoodBasketV2Quote,
} from "./life-food-basket-v2.ts";
import {
  lifeFoodStartingStock,
  lifeFoodStockId,
} from "./life-food-purchase.ts";

import {
  decodeLifeFoodBasketV3OrderId,
  parseLifeFoodBasketV3Quote,
  type LifeFoodBasketV3Quote,
} from "./life-food-basket-v3.ts";

import {
  decodeLifeFoodBasketV4OrderId,
  parseLifeFoodBasketV4Quote,
  type LifeFoodBasketV4Quote,
} from "./life-food-basket-v4.ts";

type MultiQuote =
  | LifeFoodBasketV2Quote
  | LifeFoodBasketV3Quote
  | LifeFoodBasketV4Quote;
type MultiLine = MultiQuote["lines"][number];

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
  garlic: Object.freeze({
    code: "a",
    id: "j01-food-v3-stock-sun-garlic",
    count: 16,
  }),
  egg: Object.freeze({
    code: "e",
    id: "j01-food-v4-stock-sun-egg",
    count: 12,
  }),
  "chicken-pack": Object.freeze({
    code: "c",
    id: "j01-food-v4-stock-sun-chicken-pack",
    count: 6,
  }),
} as const);

type MultiReceipt<Q extends MultiQuote> = Q & Readonly<{ afterFen: number }>;
type MultiResult<Q extends MultiQuote> =
  | { ok: true; state: InventoryState; receipt: MultiReceipt<Q> }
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

function lineMove(quote: MultiQuote, line: MultiLine) {
  return `${quote.orderId}-move-${stocks[line.item].code}`;
}

/** All selected stock markers must precede the sole debit. New grants and
 * zero-fen moves must be the exact contiguous sequence after quote revision.
 * Later spending/consumption does not affect historical receipts.
 */
function matchingReceipt<Q extends MultiQuote>(
  state: InventoryState,
  quote: Q,
): MultiReceipt<Q> | undefined {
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
  const receipt = Object.assign({}, quote, { afterFen: debit.afterFen });
  Object.freeze(receipt);
  return receipt;
}

/** Persist only the final successful candidate under the existing wallet lock. */
function confirmMultiFoodPurchase<Q extends MultiQuote>(
  inventory: unknown,
  quote: Q | undefined,
): MultiResult<Q> {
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

function createLifeFoodMultiPayment<Q extends MultiQuote>(
  parse: (context: unknown, input: unknown) => Q | undefined,
  decode: (context: unknown, orderId: unknown) => Q | undefined,
) {
  return Object.freeze({
    confirm(
      context: unknown,
      inventory: unknown,
      input: unknown,
    ): MultiResult<Q> {
      return confirmMultiFoodPurchase(inventory, parse(context, input));
    },
    receipt(
      context: unknown,
      inventory: unknown,
      orderId: unknown,
    ): MultiReceipt<Q> | undefined {
      const quote = decode(context, orderId);
      const state = quote && lifeFinance(inventory);
      return quote && state ? matchingReceipt(state, quote) : undefined;
    },
  });
}

export type LifeFoodReceiptV2 = MultiReceipt<LifeFoodBasketV2Quote>;
export type LifeFoodPurchaseV2Result = MultiResult<LifeFoodBasketV2Quote>;
const v2 = createLifeFoodMultiPayment(
  parseLifeFoodBasketV2Quote,
  decodeLifeFoodBasketV2OrderId,
);
export const confirmLifeFoodPurchaseV2 = v2.confirm;
export const readLifeFoodReceiptV2 = v2.receipt;

export type LifeFoodReceiptV3 = MultiReceipt<LifeFoodBasketV3Quote>;
export type LifeFoodPurchaseV3Result = MultiResult<LifeFoodBasketV3Quote>;
const v3 = createLifeFoodMultiPayment(
  parseLifeFoodBasketV3Quote,
  decodeLifeFoodBasketV3OrderId,
);
export const confirmLifeFoodPurchaseV3 = v3.confirm;
export const readLifeFoodReceiptV3 = v3.receipt;

export type LifeFoodReceiptV4 = MultiReceipt<LifeFoodBasketV4Quote>;
export type LifeFoodPurchaseV4Result = MultiResult<LifeFoodBasketV4Quote>;
const v4 = createLifeFoodMultiPayment(
  parseLifeFoodBasketV4Quote,
  decodeLifeFoodBasketV4OrderId,
);
export const confirmLifeFoodPurchaseV4 = v4.confirm;
export const readLifeFoodReceiptV4 = v4.receipt;

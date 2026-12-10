import {
  readInventory,
  transactInventory,
  type InventoryResult,
  type InventoryState,
} from "./inventory.ts";
import {
  decodeLifeFoodBasketOrderId,
  lifeFoodCatalog,
  parseLifeFoodBasketQuote,
  type LifeFoodBasketQuote,
} from "./life-food-basket.ts";

const offer = lifeFoodCatalog.banana;
export const lifeFoodStockId = "j01-food-v1-stock-sun-banana";
export const lifeFoodStartingStock = 8;

export type LifeFoodReceipt = LifeFoodBasketQuote &
  Readonly<{ afterFen: number }>;

export type LifeFoodPurchaseResult =
  | { ok: true; state: InventoryState; receipt: LifeFoodReceipt }
  | {
      ok: false;
      reason:
        | Extract<InventoryResult, { ok: false }>["reason"]
        | "changed"
        | "out-of-stock";
    };

function lifeFinance(inventory: unknown): InventoryState | undefined {
  const state = readInventory(inventory, "beijing");
  return state?.openingFen === 0 ? state : undefined;
}

function matchingReceipt(
  state: InventoryState,
  quote: LifeFoodBasketQuote,
): LifeFoodReceipt | undefined {
  const stockAt = state.applied.indexOf(lifeFoodStockId);
  const orderAt = state.applied.indexOf(quote.orderId);
  // Match the original pre-purchase revision, including the single
  // optional initial stock grant in the same accepted transaction.
  if (
    stockAt < 0 ||
    orderAt < 0 ||
    stockAt >= orderAt ||
    orderAt !==
      quote.expectedRevision + (stockAt === quote.expectedRevision ? 1 : 0)
  )
    return;
  const row = state.wallet.find(({ id }) => id === quote.orderId);
  if (!row || row.deltaFen !== -quote.totalFen) return;
  return Object.freeze({ ...quote, afterFen: row.afterFen });
}

/** An order ID describes terms, but only a matching historical Life debit
 * publishes a receipt. Neither a quote nor a stock grant implies payment.
 */
export function readLifeFoodReceipt(
  context: unknown,
  inventory: unknown,
  orderId: unknown,
): LifeFoodReceipt | undefined {
  const quote = decodeLifeFoodBasketOrderId(context, orderId);
  if (!quote) return;
  const state = lifeFinance(inventory);
  if (state) return matchingReceipt(state, quote);
}

/** Compute one candidate. The caller must hold the existing Life wallet lock
 * and persist only this final candidate, never the stock grant by itself.
 */
export function confirmLifeFoodPurchase(
  context: unknown,
  inventory: unknown,
  input: unknown,
): LifeFoodPurchaseResult {
  const quote = parseLifeFoodBasketQuote(context, input);
  const state = quote && lifeFinance(inventory);
  const line = quote?.lines[0];
  if (!quote || !state || !line) return { ok: false, reason: "invalid" };
  if (state.applied.includes(quote.orderId))
    return { ok: false, reason: "duplicate" };
  if (state.applied.length !== quote.expectedRevision)
    return { ok: false, reason: "changed" };

  const started = state.applied.includes(lifeFoodStockId);
  const stock = state.lines.find(
    (line) =>
      line.kind === "stack" &&
      line.item === offer.item &&
      line.owner === offer.merchant,
  );
  // An old or foreign stack without this stock run's marker cannot
  // retroactively become the guaranteed finite starting supply.
  if (!started && stock) return { ok: false, reason: "invalid" };
  const available = started
    ? stock?.kind === "stack"
      ? stock.count
      : 0
    : lifeFoodStartingStock;
  if (line.quantity > available) return { ok: false, reason: "out-of-stock" };
  if (state.fen < quote.totalFen) return { ok: false, reason: "balance" };

  let candidate = state;
  if (!started) {
    const grant = transactInventory(state, {
      id: lifeFoodStockId,
      type: "grant",
      line: {
        kind: "stack",
        item: offer.item,
        owner: offer.merchant,
        count: lifeFoodStartingStock,
      },
    });
    if (!grant.ok) return grant;
    candidate = grant.state;
  }
  const buy = transactInventory(candidate, {
    id: quote.orderId,
    type: "buy",
    merchant: offer.merchant,
    item: { kind: "stack", item: offer.item, count: line.quantity },
    priceFen: quote.totalFen,
  });
  if (!buy.ok) return buy;
  const receipt = matchingReceipt(buy.state, quote);
  return receipt
    ? { ok: true, state: buy.state, receipt }
    : { ok: false, reason: "invalid" };
}

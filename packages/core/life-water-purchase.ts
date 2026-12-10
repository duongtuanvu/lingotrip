import {
  readInventory,
  transactInventory,
  type InventoryResult,
  type InventoryState,
} from "./inventory.ts";

const merchant = "npc:convenience:qiao";
const stockId = "life-stock-convenience-qiao-v1";
const orderPrefix = "life-expense-water-qiao-r";
const stockCount = 12;
const priceFen = 300;
const orderPattern = /^life-expense-water-qiao-r(?:0|[1-9][0-9]{0,3})$/u;

export type LifeWaterQuote = Readonly<{
  orderId: string;
  expectedRevision: number;
  quantity: 1;
  priceFen: typeof priceFen;
}>;

export type LifeWaterReceipt = Readonly<{
  orderId: string;
  quantity: 1;
  priceFen: typeof priceFen;
  afterFen: number;
}>;

export type LifeWaterPurchaseResult =
  | { ok: true; state: InventoryState; receipt: LifeWaterReceipt }
  | {
      ok: false;
      reason:
        | Extract<InventoryResult, { ok: false }>["reason"]
        | "changed"
        | "out-of-stock";
    };

function lifeShopInventory(
  context: unknown,
  inventory: unknown,
): InventoryState | undefined {
  if (!context || typeof context !== "object" || Array.isArray(context)) return;
  const scope = context as Record<string, unknown>;
  if (
    !["mode", "destination", "world"].every((key) =>
      Object.hasOwn(scope, key),
    ) ||
    scope.mode !== "life" ||
    scope.destination !== "china" ||
    scope.world !== "convenience"
  )
    return;
  const state = readInventory(inventory, "beijing");
  // A Life wallet always starts at zero; Travel's starter balance is unrelated.
  return state?.openingFen === 0 ? state : undefined;
}

function revisionId(revision: number) {
  return orderPrefix + revision;
}

/** Build one local simulated offer. Viewing a price does not buy anything. */
export function getLifeWaterQuote(
  context: unknown,
  inventory: unknown,
): LifeWaterQuote | undefined {
  const state = lifeShopInventory(context, inventory);
  if (!state) return;
  const expectedRevision = state.applied.length;
  return {
    orderId: revisionId(expectedRevision),
    expectedRevision,
    quantity: 1,
    priceFen,
  };
}

/** Resolve an existing receipt from the Life wallet without posting anything. */
export function readLifeWaterReceipt(
  context: unknown,
  inventory: unknown,
  orderId: unknown,
): LifeWaterReceipt | undefined {
  const state = lifeShopInventory(context, inventory);
  if (!state || typeof orderId !== "string" || !orderPattern.test(orderId))
    return;
  const entry = state.wallet.find((item) => item.id === orderId);
  if (entry?.deltaFen !== -priceFen) return;
  return { orderId, quantity: 1, priceFen, afterFen: entry.afterFen };
}

/**
 * Calculate a single purchase. This never writes storage and does not handle
 * funds outside the game. Persist only the final successful state while holding
 * the Life wallet lock, never the candidate stock grant on its own.
 */
export function confirmLifeWaterPurchase(
  context: unknown,
  inventory: unknown,
  quote: unknown,
): LifeWaterPurchaseResult {
  const state = lifeShopInventory(context, inventory);
  if (!state || !quote || typeof quote !== "object" || Array.isArray(quote))
    return { ok: false, reason: "invalid" };
  const fields = ["orderId", "expectedRevision", "quantity", "priceFen"];
  if (!fields.every((key) => Object.hasOwn(quote, key)))
    return { ok: false, reason: "invalid" };
  const input = quote as Record<string, unknown>;
  const { expectedRevision, orderId } = input;
  if (
    typeof expectedRevision !== "number" ||
    !Number.isSafeInteger(expectedRevision) ||
    expectedRevision < 0 ||
    typeof orderId !== "string" ||
    !orderPattern.test(orderId) ||
    orderId !== revisionId(expectedRevision) ||
    input.quantity !== 1 ||
    input.priceFen !== priceFen
  )
    return { ok: false, reason: "invalid" };

  if (state.applied.includes(orderId))
    return { ok: false, reason: "duplicate" };
  if (state.applied.length !== expectedRevision)
    return { ok: false, reason: "changed" };
  const waterStock = state.lines.find(
    (line) =>
      line.kind === "stack" && line.item === "water" && line.owner === merchant,
  );
  const needsStock = !waterStock && !state.applied.includes(stockId);
  if (!waterStock && !needsStock) return { ok: false, reason: "out-of-stock" };
  if (state.fen < priceFen) return { ok: false, reason: "balance" };

  let candidate = state;
  if (needsStock) {
    const seeded = transactInventory(state, {
      id: stockId,
      type: "grant",
      line: {
        kind: "stack",
        item: "water",
        owner: merchant,
        count: stockCount,
      },
    });
    if (!seeded.ok) return seeded;
    candidate = seeded.state;
  }
  const purchased = transactInventory(candidate, {
    id: orderId,
    type: "buy",
    merchant,
    item: { kind: "stack", item: "water", count: 1 },
    priceFen,
  });
  if (!purchased.ok) return purchased;
  return {
    ok: true,
    state: purchased.state,
    receipt: { orderId, quantity: 1, priceFen, afterFen: purchased.state.fen },
  };
}

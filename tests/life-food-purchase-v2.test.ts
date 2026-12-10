import assert from "node:assert/strict";
import test from "node:test";
import {
  readInventory,
  transactInventory,
  type InventoryState,
} from "../packages/core/inventory.ts";
import { quoteLifeFoodBasketV2 } from "../packages/core/life-food-basket-v2.ts";
import { quoteLifeFoodBasket } from "../packages/core/life-food-basket.ts";
import {
  confirmLifeFoodPurchase,
  readLifeFoodReceipt,
  lifeFoodStockId,
} from "../packages/core/life-food-purchase.ts";
import {
  confirmLifeFoodPurchaseV2,
  readLifeFoodReceiptV2,
} from "../packages/core/life-food-purchase-v2.ts";
import {
  confirmLifeWaterPurchase,
  getLifeWaterQuote,
  readLifeWaterReceipt,
} from "../packages/core/life-water-purchase.ts";

const market = { mode: "life", destination: "china", world: "market" };
const convenience = { ...market, world: "convenience" };
const tomatoStock = "j01-food-v2-stock-sun-tomato";
const riceStock = "j01-food-v2-stock-sun-rice";
const tomato = (quantity: number) => ({ item: "tomato", quantity });
const rice = (quantity: number) => ({ item: "rice", quantity });
const banana = (quantity: number) => ({ item: "banana", quantity });
const original = (amount = 2000): InventoryState => ({
  version: 1,
  journey: "beijing",
  openingFen: 0,
  fen: amount,
  applied: ["life-wage-before"],
  wallet: [{ id: "life-wage-before", deltaFen: amount, afterFen: amount }],
  lines: [],
});
const snapshot = (state: InventoryState): InventoryState =>
  JSON.parse(JSON.stringify(state));
function quote(state: InventoryState, lines = [tomato(2), rice(5)]) {
  const q = quoteLifeFoodBasketV2(market, state.applied.length, lines);
  assert.ok(q);
  return q;
}
function buy(
  state: InventoryState,
  lines?: { item: string; quantity: number }[],
) {
  const result = confirmLifeFoodPurchaseV2(market, state, quote(state, lines));
  assert.ok(result.ok, result.ok ? "" : result.reason);
  return result;
}
function balance(state: InventoryState, item: string, owner: string) {
  const line = state.lines.find((l) => l.owner === owner && l.item === item);
  return line?.kind === "stack" ? line.count : 0;
}

test("two products grant finite stock, move in canonical order and charge one aggregate debit", () => {
  const state = original(700);
  const old = snapshot(state);
  const result = buy(state, [rice(5), tomato(2)]);
  const id = result.receipt.orderId;
  assert.deepEqual(state, old);
  assert.deepEqual(result.state.applied, [
    "life-wage-before",
    tomatoStock,
    riceStock,
    id + "-move-t",
    id + "-move-g",
    id,
  ]);
  assert.deepEqual(result.state.wallet, [
    ...old.wallet,
    { id, deltaFen: -700, afterFen: 0 },
  ]);
  assert.equal(balance(result.state, "tomato", "npc:market:sun"), 10);
  assert.equal(balance(result.state, "rice", "npc:market:sun"), 35);
  assert.equal(balance(result.state, "tomato", "player"), 2);
  assert.equal(balance(result.state, "rice", "player"), 5);
  assert.equal(result.receipt.afterFen, 0);
  assert.deepEqual(
    readInventory(snapshot(result.state), "beijing"),
    result.state,
  );
});

test("v2 and v1 share one banana stock; legacy banana and G09 receipt remain intact", () => {
  const state = original(3000);
  const waterQuote = getLifeWaterQuote(convenience, state)!;
  const water = confirmLifeWaterPurchase(convenience, state, waterQuote);
  assert.ok(water.ok);
  const bananaQuote = quoteLifeFoodBasket(market, water.state.applied.length, [
    banana(3),
  ])!;
  const oldBanana = confirmLifeFoodPurchase(market, water.state, bananaQuote);
  assert.ok(oldBanana.ok);
  const mixed = buy(oldBanana.state, [tomato(1), banana(2)]);
  assert.equal(
    mixed.state.applied.filter((id) => id === lifeFoodStockId).length,
    1,
  );
  assert.equal(balance(mixed.state, "banana", "npc:market:sun"), 3);
  assert.equal(balance(mixed.state, "banana", "player"), 5);
  assert.deepEqual(
    readLifeFoodReceipt(market, mixed.state, bananaQuote.orderId),
    oldBanana.receipt,
  );
  assert.deepEqual(
    readLifeWaterReceipt(convenience, mixed.state, waterQuote.orderId),
    water.receipt,
  );
  assert.deepEqual(
    mixed.state.wallet.slice(0, oldBanana.state.wallet.length),
    oldBanana.state.wallet,
  );
  assert.equal(
    readLifeFoodReceiptV2(market, mixed.state, bananaQuote.orderId),
    undefined,
  );
  assert.equal(
    readLifeFoodReceiptV2(market, mixed.state, waterQuote.orderId),
    undefined,
  );
  assert.equal(
    readLifeFoodReceipt(market, mixed.state, mixed.receipt.orderId),
    undefined,
  );
  const lastV1 = quoteLifeFoodBasket(market, mixed.state.applied.length, [
    banana(3),
  ])!;
  const next = confirmLifeFoodPurchase(market, mixed.state, lastV1);
  assert.ok(next.ok);
  assert.equal(balance(next.state, "banana", "npc:market:sun"), 0);
  assert.deepEqual(
    readLifeFoodReceiptV2(market, next.state, mixed.receipt.orderId),
    mixed.receipt,
  );
});

test("duplicate, competing cart, insufficient balance and second SKU shortage are nonmutating", () => {
  const state = original();
  const first = quote(state);
  const second = quote(state, [tomato(3), rice(5)]);
  const paid = buy(state);
  const current = snapshot(paid.state);
  assert.deepEqual(confirmLifeFoodPurchaseV2(market, current, first), {
    ok: false,
    reason: "duplicate",
  });
  assert.deepEqual(confirmLifeFoodPurchaseV2(market, current, second), {
    ok: false,
    reason: "changed",
  });
  const shortFunds = original(699);
  assert.deepEqual(
    confirmLifeFoodPurchaseV2(market, shortFunds, quote(shortFunds)),
    { ok: false, reason: "balance" },
  );
  assert.deepEqual(shortFunds, original(699));
  const riceGone = buy(original(8000), [rice(40)]).state;
  const before = snapshot(riceGone);
  assert.deepEqual(
    confirmLifeFoodPurchaseV2(market, riceGone, quote(riceGone)),
    { ok: false, reason: "out-of-stock" },
  );
  assert.deepEqual(riceGone, before);
  assert.equal(riceGone.applied.includes(tomatoStock), false);
  assert.deepEqual(current, paid.state);
});

test("late second SKU stack capacity and action cap failures leave no provisional writes", () => {
  const stockPacked = original();
  stockPacked.lines.push({
    kind: "stack",
    item: "rice",
    owner: "player",
    count: 999,
  });
  const old = snapshot(stockPacked);
  assert.deepEqual(
    confirmLifeFoodPurchaseV2(market, stockPacked, quote(stockPacked)),
    { ok: false, reason: "capacity" },
  );
  assert.deepEqual(stockPacked, old);
  const budget = original();
  budget.applied.push(
    tomatoStock,
    riceStock,
    ...Array.from({ length: 4091 }, (_, i) => `prior-${i}`),
  );
  budget.lines.push(
    { kind: "stack", item: "tomato", owner: "npc:market:sun", count: 12 },
    { kind: "stack", item: "rice", owner: "npc:market:sun", count: 40 },
  );
  assert.equal(budget.applied.length, 4094);
  const before = snapshot(budget);
  // Both moves can succeed on the candidate, but no action slot remains for the debit.
  assert.deepEqual(confirmLifeFoodPurchaseV2(market, budget, quote(budget)), {
    ok: false,
    reason: "capacity",
  });
  assert.deepEqual(budget, before);
});

test("receipt enforces exact symbol/position and zero-fen entries, and survives later credit", () => {
  const state = original();
  const bought = buy(state);
  const id = bought.receipt.orderId;
  assert.equal(readLifeFoodReceiptV2(market, state, id), undefined);
  const later = transactInventory(bought.state, {
    id: "life-wage-after",
    type: "credit",
    fen: 123,
  });
  assert.ok(later.ok);
  assert.equal(later.state.fen, 1423);
  assert.deepEqual(
    readLifeFoodReceiptV2(market, snapshot(later.state), id),
    bought.receipt,
  );
  const swaps = snapshot(bought.state);
  [swaps.applied[3], swaps.applied[4]] = [swaps.applied[4], swaps.applied[3]];
  assert.ok(readInventory(swaps, "beijing"));
  assert.equal(readLifeFoodReceiptV2(market, swaps, id), undefined);
  for (const forced of [tomatoStock, id + "-move-g"]) {
    const monetary = snapshot(bought.state);
    monetary.fen++;
    monetary.wallet[1].afterFen++;
    monetary.wallet.splice(1, 0, { id: forced, deltaFen: 1, afterFen: 2001 });
    assert.ok(readInventory(monetary, "beijing"));
    assert.equal(readLifeFoodReceiptV2(market, monetary, id), undefined);
  }
  const mispriced = snapshot(bought.state);
  mispriced.fen++;
  mispriced.wallet[1].deltaFen++;
  mispriced.wallet[1].afterFen++;
  assert.ok(readInventory(mispriced, "beijing"));
  assert.equal(readLifeFoodReceiptV2(market, mispriced, id), undefined);
});

test("market Life authority, valid wallet opening and canonical quote are required", () => {
  const state = original();
  const expected = quote(state);
  const paid = buy(state);
  for (const context of [
    null,
    convenience,
    { ...market, mode: "travel" },
    { ...market, destination: "uk" },
  ]) {
    assert.deepEqual(confirmLifeFoodPurchaseV2(context, state, expected), {
      ok: false,
      reason: "invalid",
    });
    assert.equal(
      readLifeFoodReceiptV2(context, paid.state, paid.receipt.orderId),
      undefined,
    );
  }
  const travel = {
    ...state,
    openingFen: 30000,
    fen: 30000,
    wallet: [],
    applied: [],
  };
  assert.ok(readInventory(travel, "beijing"));
  assert.deepEqual(confirmLifeFoodPurchaseV2(market, travel, quote(travel)), {
    ok: false,
    reason: "invalid",
  });
  assert.deepEqual(
    confirmLifeFoodPurchaseV2(market, state, { ...expected, totalFen: 1 }),
    { ok: false, reason: "invalid" },
  );
});

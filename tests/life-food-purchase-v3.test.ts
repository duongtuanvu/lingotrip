import assert from "node:assert/strict";
import test from "node:test";
import {
  transactInventory,
  type InventoryState,
} from "../packages/core/inventory.ts";
import { quoteLifeFoodBasketV2 } from "../packages/core/life-food-basket-v2.ts";
import { quoteLifeFoodBasketV3 } from "../packages/core/life-food-basket-v3.ts";
import {
  confirmLifeFoodPurchaseV2,
  readLifeFoodReceiptV2,
} from "../packages/core/life-food-purchase-v2.ts";
import {
  confirmLifeFoodPurchaseV3,
  readLifeFoodReceiptV3,
} from "../packages/core/life-food-purchase-v3.ts";

const market = { mode: "life", destination: "china", world: "market" };
function initial(fen: number) {
  const state: InventoryState = {
    version: 1,
    journey: "beijing",
    fen: 0,
    openingFen: 0,
    wallet: [],
    lines: [],
    applied: [],
  };
  const credit = transactInventory(state, {
    type: "credit",
    id: "life-wage-fixture",
    fen,
  });
  assert.ok(credit.ok);
  return credit.state;
}
function garlic(state: InventoryState, quantity = 2) {
  const q = quoteLifeFoodBasketV3(market, state.applied.length, [
    { item: "garlic", quantity },
    { item: "rice", quantity: 5 },
  ]);
  assert.ok(q);
  return q;
}

test("v3 uses existing v2 rice stock and receipts remain verifiable across versions", () => {
  const first = initial(1000);
  const v2Quote = quoteLifeFoodBasketV2(market, first.applied.length, [
    { item: "rice", quantity: 1 },
  ]);
  assert.ok(v2Quote);
  const old = confirmLifeFoodPurchaseV2(market, first, v2Quote);
  assert.ok(old.ok);
  const q = garlic(old.state);
  const prior = JSON.stringify(old.state);
  const bought = confirmLifeFoodPurchaseV3(market, old.state, q);
  assert.ok(bought.ok);
  assert.equal(JSON.stringify(old.state), prior);
  assert.deepEqual(bought.state.applied.slice(old.state.applied.length), [
    "j01-food-v3-stock-sun-garlic",
    q.orderId + "-move-g",
    q.orderId + "-move-a",
    q.orderId,
  ]);
  assert.equal(bought.state.fen, 280);
  assert.deepEqual(bought.state.wallet.at(-1), {
    id: q.orderId,
    deltaFen: -640,
    afterFen: 280,
  });
  assert.deepEqual(
    readLifeFoodReceiptV2(market, bought.state, v2Quote.orderId),
    old.receipt,
  );
  assert.equal(
    readLifeFoodReceiptV2(market, bought.state, q.orderId),
    undefined,
  );
  assert.deepEqual(
    readLifeFoodReceiptV3(
      market,
      JSON.parse(JSON.stringify(bought.state)),
      q.orderId,
    ),
    bought.receipt,
  );
  const corrupt = { ...bought.state, applied: [...bought.state.applied] };
  const i = corrupt.applied.indexOf(q.orderId + "-move-a");
  [corrupt.applied[i - 1], corrupt.applied[i]] = [
    corrupt.applied[i],
    corrupt.applied[i - 1],
  ];
  assert.equal(readLifeFoodReceiptV3(market, corrupt, q.orderId), undefined);
  assert.deepEqual(confirmLifeFoodPurchaseV3(market, bought.state, q), {
    ok: false,
    reason: "duplicate",
  });
});

test("insufficient money or second-line garlic shortage never changes either stock", () => {
  const low = initial(639);
  const before = JSON.stringify(low);
  assert.deepEqual(confirmLifeFoodPurchaseV3(market, low, garlic(low)), {
    ok: false,
    reason: "balance",
  });
  assert.equal(JSON.stringify(low), before);
  const ample = initial(4000);
  const sufficientBefore = JSON.stringify(ample);
  assert.deepEqual(
    confirmLifeFoodPurchaseV3(market, ample, garlic(ample, 17)),
    { ok: false, reason: "out-of-stock" },
  );
  assert.equal(JSON.stringify(ample), sufficientBefore);
});

test("a late garlic capacity error cannot leave the earlier rice move committed", () => {
  const state = initial(2000);
  state.lines.push({
    kind: "stack",
    owner: "player",
    item: "garlic",
    count: 999,
  });
  const before = JSON.stringify(state);
  assert.deepEqual(confirmLifeFoodPurchaseV3(market, state, garlic(state)), {
    ok: false,
    reason: "capacity",
  });
  assert.equal(JSON.stringify(state), before);
});

import assert from "node:assert/strict";
import test from "node:test";
import {
  readInventory,
  transactInventory,
  type InventoryState,
} from "../packages/core/inventory.ts";
import { quoteLifeFoodBasket } from "../packages/core/life-food-basket.ts";
import {
  confirmLifeFoodPurchase,
  lifeFoodStartingStock,
  lifeFoodStockId,
  readLifeFoodReceipt,
} from "../packages/core/life-food-purchase.ts";
import {
  confirmLifeWaterPurchase,
  getLifeWaterQuote,
  readLifeWaterReceipt,
} from "../packages/core/life-water-purchase.ts";

const market = { mode: "life", destination: "china", world: "market" };
const qiao = { ...market, world: "convenience" };
const empty = (): InventoryState => ({
  version: 1,
  journey: "beijing",
  fen: 0,
  openingFen: 0,
  wallet: [],
  applied: [],
  lines: [],
});
function saveRoundtrip(state: InventoryState): InventoryState {
  return JSON.parse(JSON.stringify(state));
}
function grantFunds(state: InventoryState, id: string, fen: number) {
  const result = transactInventory(state, { type: "credit", id, fen });
  if (!result.ok) throw new Error(result.reason);
  return result.state;
}
function quote(state: InventoryState, quantity: number) {
  const draft = quoteLifeFoodBasket(market, state.applied.length, [
    { item: "banana", quantity },
  ]);
  assert.ok(draft);
  return draft;
}
function buy(state: InventoryState, quantity: number) {
  const result = confirmLifeFoodPurchase(market, state, quote(state, quantity));
  if (!result.ok) throw new Error(result.reason);
  return result;
}

test("one finite initial grant then one exact debit; source never mutates", () => {
  const original = grantFunds(empty(), "life-wage-sample", 400);
  const before = saveRoundtrip(original);
  const bought = buy(original, 2);
  assert.deepEqual(original, before);
  assert.deepEqual(bought.state.applied, [
    "life-wage-sample",
    lifeFoodStockId,
    bought.receipt.orderId,
  ]);
  assert.deepEqual(bought.state.wallet, [
    { id: "life-wage-sample", deltaFen: 400, afterFen: 400 },
    { id: bought.receipt.orderId, deltaFen: -400, afterFen: 0 },
  ]);
  assert.equal(bought.state.fen, 0);
  assert.equal(bought.state.openingFen, 0);
  assert.deepEqual(bought.state.lines, [
    { kind: "stack", item: "banana", owner: "npc:market:sun", count: 6 },
    { kind: "stack", item: "banana", owner: "player", count: 2 },
  ]);
  assert.equal(bought.receipt.afterFen, 0);
  assert.deepEqual(
    readInventory(saveRoundtrip(bought.state), "beijing"),
    bought.state,
  );
});

test("insufficient funds/stock never produce phantom inventory or reseed depleted stock", () => {
  const state = grantFunds(empty(), "life-wage-short", 399);
  const before = saveRoundtrip(state);
  assert.deepEqual(confirmLifeFoodPurchase(market, state, quote(state, 2)), {
    ok: false,
    reason: "balance",
  });
  assert.deepEqual(state, before);
  const wealthy = grantFunds(state, "life-wage-extra", 4000);
  assert.deepEqual(
    confirmLifeFoodPurchase(
      market,
      wealthy,
      quote(wealthy, lifeFoodStartingStock + 1),
    ),
    {
      ok: false,
      reason: "out-of-stock",
    },
  );
  assert.equal(wealthy.applied.includes(lifeFoodStockId), false);
  const all = buy(wealthy, lifeFoodStartingStock);
  assert.equal(
    all.state.lines.some(({ owner }) => owner === "npc:market:sun"),
    false,
  );
  const depleted = saveRoundtrip(all.state);
  assert.deepEqual(
    confirmLifeFoodPurchase(market, all.state, quote(all.state, 1)),
    {
      ok: false,
      reason: "out-of-stock",
    },
  );
  assert.deepEqual(all.state, depleted);
  const partial = buy(wealthy, lifeFoodStartingStock - 1);
  const last = buy(partial.state, 1);
  assert.equal(
    last.state.applied.filter((id) => id === lifeFoodStockId).length,
    1,
  );
  assert.deepEqual(
    readLifeFoodReceipt(market, last.state, last.receipt.orderId),
    last.receipt,
  );
});

test("quote concurrency is stale or duplicate, never a second debit", () => {
  const original = grantFunds(empty(), "life-wage-quote", 1000);
  const first = quote(original, 2);
  const different = quote(original, 3);
  const posted = buy(original, 2);
  const before = saveRoundtrip(posted.state);
  assert.deepEqual(confirmLifeFoodPurchase(market, posted.state, first), {
    ok: false,
    reason: "duplicate",
  });
  assert.deepEqual(confirmLifeFoodPurchase(market, posted.state, different), {
    ok: false,
    reason: "changed",
  });
  assert.deepEqual(posted.state, before);
  assert.deepEqual(
    confirmLifeFoodPurchase(
      market,
      grantFunds(original, "life-wage-other", 1),
      first,
    ),
    {
      ok: false,
      reason: "changed",
    },
  );
});

test("read receipt after reload and unrelated credit, not from a quote or forged journal", () => {
  const state = grantFunds(empty(), "life-wage-receipt", 1000);
  const order = quote(state, 2);
  assert.equal(readLifeFoodReceipt(market, state, order.orderId), undefined);
  const bought = buy(state, 2);
  const reload = saveRoundtrip(grantFunds(bought.state, "life-wage-after", 50));
  assert.equal(reload.fen, 650);
  assert.deepEqual(
    readLifeFoodReceipt(market, reload, order.orderId),
    bought.receipt,
  );
  assert.equal(bought.receipt.afterFen, 600);
  const economicOnly = transactInventory(state, {
    id: order.orderId,
    type: "debit",
    fen: 400,
  });
  assert.ok(economicOnly.ok);
  assert.equal(
    readLifeFoodReceipt(market, economicOnly.state, order.orderId),
    undefined,
  );
  const tampered = saveRoundtrip(bought.state);
  tampered.wallet[1].deltaFen = -399;
  tampered.wallet[1].afterFen = 601;
  tampered.fen = 601;
  assert.ok(readInventory(tampered, "beijing"));
  assert.equal(readLifeFoodReceipt(market, tampered, order.orderId), undefined);
  const wrongRevision = saveRoundtrip(bought.state);
  wrongRevision.applied.splice(1, 0, "standalone-other-command");
  assert.ok(readInventory(wrongRevision, "beijing"));
  assert.equal(
    readLifeFoodReceipt(market, wrongRevision, order.orderId),
    undefined,
  );
});

test("Life claims and old G09 receipt remain separate; invalid contexts cannot buy/read", () => {
  const funded = grantFunds(empty(), "life-wage-water", 1000);
  const waterOffer = getLifeWaterQuote(qiao, funded);
  assert.ok(waterOffer);
  const water = confirmLifeWaterPurchase(qiao, funded, waterOffer);
  assert.ok(water.ok);
  const valid = quote(water.state, 1);
  for (const scope of [
    null,
    qiao,
    { ...market, mode: "travel" },
    { ...market, destination: "uk" },
  ]) {
    assert.deepEqual(confirmLifeFoodPurchase(scope, water.state, valid), {
      ok: false,
      reason: "invalid",
    });
    assert.equal(
      readLifeFoodReceipt(scope, water.state, valid.orderId),
      undefined,
    );
  }
  const travelStarter: InventoryState = {
    ...empty(),
    openingFen: 30_000,
    fen: 30_000,
  };
  assert.ok(readInventory(travelStarter, "beijing"));
  assert.deepEqual(confirmLifeFoodPurchase(market, travelStarter, valid), {
    ok: false,
    reason: "invalid",
  });
  const banana = buy(water.state, 1);
  assert.equal(
    readLifeFoodReceipt(market, banana.state, water.receipt.orderId),
    undefined,
  );
  assert.equal(
    readLifeWaterReceipt(qiao, banana.state, banana.receipt.orderId),
    undefined,
  );
  assert.deepEqual(
    readLifeWaterReceipt(qiao, banana.state, water.receipt.orderId),
    water.receipt,
  );
  assert.deepEqual(
    banana.state.lines.filter(({ item }) => item === "water"),
    water.state.lines.filter(({ item }) => item === "water"),
  );
  assert.deepEqual(
    banana.state.wallet.slice(0, water.state.wallet.length),
    water.state.wallet,
  );
});

test("capacity failure after provisional grant does not leak grant, debit or stock", () => {
  const funded = grantFunds(empty(), "life-wage-capped", 1000);
  const capped = {
    ...funded,
    applied: [
      funded.applied[0],
      ...Array.from({ length: 4094 }, (_, i) => `other-${i}`),
    ],
  };
  const before = saveRoundtrip(capped);
  assert.equal(capped.applied.length, 4095);
  assert.deepEqual(confirmLifeFoodPurchase(market, capped, quote(capped, 1)), {
    ok: false,
    reason: "capacity",
  });
  assert.deepEqual(capped, before);
  const stockPacked = {
    ...funded,
    lines: [
      { kind: "stack", item: "banana", owner: "player", count: 999 },
    ] as InventoryState["lines"],
  };
  const packedBefore = saveRoundtrip(stockPacked);
  assert.deepEqual(
    confirmLifeFoodPurchase(market, stockPacked, quote(stockPacked, 1)),
    {
      ok: false,
      reason: "capacity",
    },
  );
  assert.deepEqual(stockPacked, packedBefore);
});

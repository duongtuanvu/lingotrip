import assert from "node:assert/strict";
import test from "node:test";
import type { InventoryState } from "../packages/core/inventory.ts";
import { quoteLifeFoodBasketV4 } from "../packages/core/life-food-basket-v4.ts";
import {
  confirmLifeFoodPurchaseV4,
  readLifeFoodReceiptV4,
} from "../packages/core/life-food-purchase-v4.ts";
import { quoteLifeFoodBasketV3 } from "../packages/core/life-food-basket-v3.ts";
import {
  confirmLifeFoodPurchaseV3,
  readLifeFoodReceiptV3,
} from "../packages/core/life-food-purchase-v3.ts";

const market = { mode: "life", destination: "china", world: "market" };
function seed(fen = 4000): InventoryState {
  return {
    version: 1,
    journey: "beijing",
    openingFen: 0,
    fen,
    wallet: [{ id: "life-wage-fixture", deltaFen: fen, afterFen: fen }],
    applied: ["life-wage-fixture"],
    lines: [],
  };
}
function basket(state: InventoryState, egg = 2, chicken = 1) {
  return quoteLifeFoodBasketV4(market, state.applied.length, [
    { item: "egg", quantity: egg },
    { item: "chicken-pack", quantity: chicken },
  ])!;
}
test("one v4 debit moves eggs and sealed packs while historical garlic receipt survives", () => {
  const base = seed();
  const oldQuote = quoteLifeFoodBasketV3(market, base.applied.length, [
    { item: "garlic", quantity: 1 },
  ])!;
  const old = confirmLifeFoodPurchaseV3(market, base, oldQuote);
  assert.ok(old.ok);
  const quote = basket(old.state);
  const result = confirmLifeFoodPurchaseV4(market, old.state, quote);
  assert.ok(result.ok);
  assert.equal(result.state.fen, 2480);
  assert.deepEqual(result.state.wallet.slice(old.state.wallet.length), [
    { id: quote.orderId, deltaFen: -1400, afterFen: 2480 },
  ]);
  for (const [item, player, vendor] of [
    ["egg", 2, 10],
    ["chicken-pack", 1, 5],
  ] as const) {
    assert.deepEqual(
      result.state.lines
        .filter((x) => x.item === item)
        .map((x) => (x.kind === "stack" ? [x.owner, x.count] : []))
        .sort(),
      [
        ["npc:market:sun", vendor],
        ["player", player],
      ],
    );
  }
  assert.deepEqual(
    readLifeFoodReceiptV3(market, result.state, oldQuote.orderId),
    old.receipt,
  );
  assert.deepEqual(
    readLifeFoodReceiptV4(market, result.state, quote.orderId),
    result.receipt,
  );
  assert.deepEqual(confirmLifeFoodPurchaseV4(market, result.state, quote), {
    ok: false,
    reason: "duplicate",
  });
});

test("basket rejection never leaks an egg when packs are out of stock or funds are short", () => {
  const start = seed();
  const before = structuredClone(start);
  assert.deepEqual(
    confirmLifeFoodPurchaseV4(market, start, basket(start, 2, 7)),
    { ok: false, reason: "out-of-stock" },
  );
  assert.deepEqual(start, before);
  const short = seed(1399);
  const shortBefore = structuredClone(short);
  assert.deepEqual(confirmLifeFoodPurchaseV4(market, short, basket(short)), {
    ok: false,
    reason: "balance",
  });
  assert.deepEqual(short, shortBefore);
});

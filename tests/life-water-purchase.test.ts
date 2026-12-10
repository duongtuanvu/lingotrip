import assert from "node:assert/strict";
import test from "node:test";
import { type InventoryState } from "../packages/core/inventory.ts";
import {
  confirmLifeWaterPurchase,
  getLifeWaterQuote,
  readLifeWaterReceipt,
} from "../packages/core/life-water-purchase.ts";
import { postLifeWalletEntry } from "../packages/core/life-wallet.ts";

const context = { mode: "life", destination: "china", world: "convenience" };
const empty: InventoryState = {
  version: 1,
  journey: "beijing",
  fen: 0,
  openingFen: 0,
  wallet: [],
  applied: [],
  lines: [],
};

function funded(amountFen: number) {
  const result = postLifeWalletEntry("china", empty, {
    kind: "wage",
    shiftId: "test-shift",
    amountFen,
  });
  assert(result.ok);
  return result.state;
}

test("one deliberate payment spends 300 fen and places a bottle in the Life bag", () => {
  const initial = funded(800);
  const before = structuredClone(initial);
  const quote = getLifeWaterQuote(context, initial);
  assert.deepEqual(initial, before);
  assert(quote);
  assert.equal(quote.quantity, 1);
  assert.equal(quote.priceFen, 300);
  const result = confirmLifeWaterPurchase(context, initial, quote);
  assert(result.ok);
  assert.deepEqual(initial, before);
  assert.equal(result.state.fen, 500);
  assert.equal(result.state.wallet.length, 2);
  assert.deepEqual(result.state.lines, [
    { kind: "stack", item: "water", owner: "npc:convenience:qiao", count: 11 },
    { kind: "stack", item: "water", owner: "player", count: 1 },
  ]);
  assert.deepEqual(result.receipt, {
    orderId: quote.orderId,
    quantity: 1,
    priceFen: 300,
    afterFen: 500,
  });
});

test("retry after reload cannot charge again, and a fresh quote can buy another", () => {
  const initial = funded(800);
  const quote = getLifeWaterQuote(context, initial)!;
  const first = confirmLifeWaterPurchase(context, initial, quote);
  assert(first.ok);
  const reloaded: InventoryState = JSON.parse(JSON.stringify(first.state));
  assert.deepEqual(confirmLifeWaterPurchase(context, reloaded, quote), {
    ok: false,
    reason: "duplicate",
  });
  assert.deepEqual(
    readLifeWaterReceipt(context, reloaded, quote.orderId),
    first.receipt,
  );
  assert.equal(
    readLifeWaterReceipt(context, initial, quote.orderId),
    undefined,
  );
  const fresh = getLifeWaterQuote(context, reloaded)!;
  assert.notEqual(fresh.orderId, quote.orderId);
  const second = confirmLifeWaterPurchase(context, reloaded, fresh);
  assert(second.ok);
  assert.equal(second.state.fen, 200);
  assert.equal(second.state.wallet.length, 3);
  assert.deepEqual(
    second.state.lines.find((line) => line.owner === "player"),
    {
      kind: "stack",
      item: "water",
      owner: "player",
      count: 2,
    },
  );
});

test("insufficient funds and exhausted stock leave inventory unchanged", () => {
  const poor = funded(299);
  const before = structuredClone(poor);
  assert.deepEqual(
    confirmLifeWaterPurchase(context, poor, getLifeWaterQuote(context, poor)),
    {
      ok: false,
      reason: "balance",
    },
  );
  assert.deepEqual(poor, before);
  let inventory = funded(5000);
  for (let i = 0; i < 12; i++) {
    const result = confirmLifeWaterPurchase(
      context,
      inventory,
      getLifeWaterQuote(context, inventory),
    );
    assert(result.ok);
    inventory = result.state;
  }
  const soldOut = structuredClone(inventory);
  assert.deepEqual(
    confirmLifeWaterPurchase(
      context,
      inventory,
      getLifeWaterQuote(context, inventory),
    ),
    {
      ok: false,
      reason: "out-of-stock",
    },
  );
  assert.deepEqual(inventory, soldOut);
  assert.equal(inventory.fen, 1400);
});

test("stale or tampered quotes and unrelated wallets fail closed", () => {
  const initial = funded(800);
  const quote = getLifeWaterQuote(context, initial)!;
  const anotherWage = postLifeWalletEntry("china", initial, {
    kind: "wage",
    shiftId: "other-test-shift",
    amountFen: 800,
  });
  assert(anotherWage.ok);
  assert.deepEqual(
    confirmLifeWaterPurchase(context, anotherWage.state, quote),
    {
      ok: false,
      reason: "changed",
    },
  );
  for (const bad of [
    { ...quote, priceFen: 1 },
    { ...quote, quantity: 2 },
    { ...quote, orderId: "other-id" },
    { ...quote, expectedRevision: 42 },
    Object.create(quote),
  ])
    assert.deepEqual(confirmLifeWaterPurchase(context, initial, bad), {
      ok: false,
      reason: "invalid",
    });
  for (const scope of [
    { ...context, mode: "travel" },
    { ...context, world: "hotel" },
    { ...context, destination: "uk" },
  ])
    assert.equal(getLifeWaterQuote(scope, initial), undefined);
  assert.equal(
    getLifeWaterQuote(context, { ...empty, journey: "london" }),
    undefined,
  );
  assert.equal(
    getLifeWaterQuote(context, { ...empty, fen: 100, openingFen: 100 }),
    undefined,
  );
});

test("a failed transfer does not retain the stock grant or debit", () => {
  const initial = funded(800);
  initial.lines.push({
    kind: "stack",
    item: "water",
    owner: "player",
    count: 999,
  });
  const before = structuredClone(initial);
  assert.deepEqual(
    confirmLifeWaterPurchase(
      context,
      initial,
      getLifeWaterQuote(context, initial),
    ),
    { ok: false, reason: "capacity" },
  );
  assert.deepEqual(initial, before);
});

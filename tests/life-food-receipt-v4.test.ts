import assert from "node:assert/strict";
import test from "node:test";
import {
  readInventory,
  type InventoryState,
} from "../packages/core/inventory.ts";
import { quoteLifeFoodBasketV4 } from "../packages/core/life-food-basket-v4.ts";
import { readLifeFoodReceiptV3 } from "../packages/core/life-food-purchase-v3.ts";
import { readLifeFoodReceiptV4 } from "../packages/core/life-food-purchase-v4.ts";
const scope = { mode: "life", destination: "china", world: "market" };
const rice = "j01-food-v2-stock-sun-rice",
  egg = "j01-food-v4-stock-sun-egg",
  chicken = "j01-food-v4-stock-sun-chicken-pack";
const quote = quoteLifeFoodBasketV4(scope, 2, [
  { item: "egg", quantity: 2 },
  { item: "chicken-pack", quantity: 1 },
  { item: "rice", quantity: 5 },
])!;
const id = quote.orderId;
function history(): InventoryState {
  return {
    version: 1,
    journey: "beijing",
    openingFen: 0,
    fen: 2300,
    applied: [
      "life-wage-before",
      rice,
      egg,
      chicken,
      id + "-move-g",
      id + "-move-e",
      id + "-move-c",
      id,
      "life-wage-after",
    ],
    wallet: [
      { id: "life-wage-before", deltaFen: 4000, afterFen: 4000 },
      { id, deltaFen: -1800, afterFen: 2200 },
      { id: "life-wage-after", deltaFen: 100, afterFen: 2300 },
    ],
    lines: [],
  };
}
test("v4 decodes exact mixed history and preserves the historical balance", () => {
  const state = history();
  assert.equal(id, "j01-food-v4-r2-g5-e2-c1");
  assert.equal(quote.totalFen, 1800);
  assert.ok(readInventory(state, "beijing"));
  const receipt = readLifeFoodReceiptV4(
    scope,
    JSON.parse(JSON.stringify(state)),
    id,
  );
  assert.deepEqual(receipt, { ...quote, afterFen: 2200 });
  assert.ok(Object.isFrozen(receipt));
  assert.equal(state.fen, 2300);
  assert.equal(readLifeFoodReceiptV3(scope, state, id), undefined);
  assert.equal(
    readLifeFoodReceiptV4({ ...scope, mode: "travel" }, state, id),
    undefined,
  );
  assert.equal(
    readLifeFoodReceiptV4({ ...scope, world: "convenience" }, state, id),
    undefined,
  );
});
test("v4 rejects arithmetically valid but noncanonical journals", () => {
  function rejects(change: (state: InventoryState) => void) {
    const state = history();
    change(state);
    assert.ok(readInventory(state, "beijing"));
    assert.equal(readLifeFoodReceiptV4(scope, state, id), undefined);
  }
  rejects((s) => {
    [s.applied[2], s.applied[3]] = [s.applied[3], s.applied[2]];
  });
  rejects((s) => {
    [s.applied[5], s.applied[6]] = [s.applied[6], s.applied[5]];
  });
  rejects((s) => {
    s.applied.splice(2, 0, "unrelated-prep");
  });
  rejects((s) => {
    s.applied.splice(s.applied.indexOf(rice), 1);
  });
  for (const fakeId of [rice, egg, id + "-move-c"])
    rejects((s) => {
      s.wallet.splice(1, 0, { id: fakeId, deltaFen: 1, afterFen: 4001 });
      s.wallet[2].afterFen++;
      s.wallet[3].afterFen++;
      s.fen++;
    });
  rejects((s) => {
    s.wallet[1].deltaFen++;
    s.wallet[1].afterFen++;
    s.wallet[2].afterFen++;
    s.fen++;
  });
  rejects((s) => {
    s.wallet.splice(1, 1);
    s.wallet[1].afterFen = 4100;
    s.fen = 4100;
  });
});

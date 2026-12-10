import assert from "node:assert/strict";
import test from "node:test";
import type { InventoryState } from "../packages/core/inventory.ts";
import { readLifeNpcMemory } from "../packages/core/life-npc-memory.ts";
import { postLifeWalletEntry } from "../packages/core/life-wallet.ts";

const context = {
  mode: "life",
  destination: "china",
  world: "hotel",
  npc: "wang",
};
const empty: InventoryState = {
  version: 1,
  journey: "beijing",
  fen: 0,
  openingFen: 0,
  applied: [],
  wallet: [],
  lines: [],
};

function claim(inventory: InventoryState, shiftId: string, amountFen = 800) {
  const result = postLifeWalletEntry("china", inventory, {
    kind: "wage",
    shiftId,
    amountFen,
  });
  assert(result.ok);
  return result.state;
}

test("the first authentic hotel receipt unlocks exactly one read-only fact", () => {
  assert.equal(readLifeNpcMemory(context, empty), undefined);
  const paid = claim(empty, "hotel-wang-training-d3-s840");
  const fact = {
    id: "completed-hotel-training",
    npc: "wang",
    firstPracticeDay: 3,
  };
  const original = structuredClone(paid);
  assert.deepEqual(readLifeNpcMemory(context, paid), fact);
  assert.deepEqual(
    readLifeNpcMemory(context, JSON.parse(JSON.stringify(paid))),
    fact,
  );
  assert.deepEqual(paid, original);
  const anotherShift = claim(paid, "hotel-wang-training-d4-s840");
  assert.deepEqual(readLifeNpcMemory(context, anotherShift), fact);
});

test("unrelated or invalid payments do not count as training evidence", () => {
  let wallet = empty;
  for (const [id, amount] of [
    ["hotel-wang-training-d1-s840", 800],
    ["hotel-wang-training-d3-s841", 800],
    ["hotel-wang-training-d3-s840", 799],
    ["hotel-wang-training-d04-s840", 800],
    ["hotel-wang-training-d4-s1440", 800],
    ["hotel-wang-training-d9999999999999-s840", 800],
    ["other-work-d3-s840", 800],
  ] as const)
    wallet = claim(wallet, id, amount);
  assert.equal(readLifeNpcMemory(context, wallet), undefined);
  assert.deepEqual(
    readLifeNpcMemory(context, claim(wallet, "hotel-wang-training-d5-s840")),
    {
      id: "completed-hotel-training",
      npc: "wang",
      firstPracticeDay: 5,
    },
  );
});

test("invalid ledger and other modes, maps, destinations and NPCs are excluded", () => {
  const paid = claim(empty, "hotel-wang-training-d3-s840");
  for (const scope of [
    { ...context, mode: "travel" },
    { ...context, destination: "uk" },
    { ...context, world: "hotel-guest-room" },
    { ...context, npc: "qiao" },
    Object.create(context),
  ])
    assert.equal(readLifeNpcMemory(scope, paid), undefined);
  assert.equal(readLifeNpcMemory(context, { ...paid, fen: 0 }), undefined);
  assert.equal(readLifeNpcMemory(context, { ...paid, version: 2 }), undefined);
  assert.equal(
    readLifeNpcMemory(context, {
      ...paid,
      openingFen: 100,
      fen: 900,
      wallet: paid.wallet.map((row) => ({ ...row, afterFen: 900 })),
    }),
    undefined,
  );
});

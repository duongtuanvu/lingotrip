import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  advanceMarketFavor,
  decodeMarketFavor,
  type MarketFavor,
} from "../packages/core/life-market-favor.ts";

const receipt = "life-wage-logistics-day-1";
const scope = {
  mode: "life",
  destination: "china",
  world: "market",
  npc: "sun",
  role: "logistics",
};
const wallet = {
  version: 1,
  journey: "beijing",
  openingFen: 0,
  fen: 600,
  lines: [],
  wallet: [{ id: receipt, deltaFen: 600, afterFen: 600 }],
  applied: [receipt],
};
const base = { scope, wallet, clock: createLifeClock(2 * 1440 + 480) };

test("help moves through the actual pickup and handoff exactly once", () => {
  const accepted = advanceMarketFavor({
    ...base,
    at: "sun",
    action: "accept",
  })!;
  assert.equal(accepted.stage, "accepted");
  assert.equal(
    advanceMarketFavor({
      ...base,
      record: accepted,
      at: "sun",
      action: "give-tape",
    }),
    undefined,
  );
  assert.equal(
    advanceMarketFavor({
      ...base,
      record: accepted,
      at: "market-scale",
      action: "pick-tape",
    }),
    undefined,
  );
  const carrying = advanceMarketFavor({
    ...base,
    record: accepted,
    at: "packing-station",
    action: "pick-tape",
  })!;
  assert.equal(carrying.stage, "carrying");
  assert.deepEqual(
    decodeMarketFavor(JSON.parse(JSON.stringify(carrying))),
    carrying,
  );
  assert.equal(
    advanceMarketFavor({
      ...base,
      record: carrying,
      at: "packing-station",
      action: "pick-tape",
    }),
    undefined,
  );
  const helped = advanceMarketFavor({
    ...base,
    clock: createLifeClock(3 * 1440 + 480),
    record: carrying,
    at: "sun",
    action: "give-tape",
  })!;
  assert.deepEqual(helped, {
    version: 1,
    stage: "helped",
    acceptedDay: 3,
    helpedDay: 4,
  });
  assert.equal(
    advanceMarketFavor({
      ...base,
      record: helped,
      at: "sun",
      action: "give-tape",
    }),
    undefined,
  );
  assert.equal(wallet.fen, 600);
  assert.deepEqual(wallet.applied, [receipt]);
});

test("decline is terminal but never charges money or invalidates acquaintance", () => {
  const declined = advanceMarketFavor({
    ...base,
    at: "sun",
    action: "decline",
  })!;
  assert.equal(declined.stage, "declined");
  for (const action of ["accept", "decline", "give-tape"] as const)
    assert.equal(
      advanceMarketFavor({ ...base, record: declined, at: "sun", action }),
      undefined,
    );
  assert.equal(
    advanceMarketFavor({
      ...base,
      record: declined,
      at: "packing-station",
      action: "pick-tape",
    }),
    undefined,
  );
  assert.equal(wallet.fen, 600);
});

test("unknown, wrong scope, same-day and corrupt saves never create help", () => {
  const offer = { ...base, at: "sun", action: "accept" } as const;
  assert.equal(
    advanceMarketFavor({ ...offer, scope: { ...scope, mode: "travel" } }),
    undefined,
  );
  assert.equal(advanceMarketFavor({ ...offer, wallet: null }), undefined);
  assert.equal(
    advanceMarketFavor({ ...offer, clock: createLifeClock(480) }),
    undefined,
  );
  assert.equal(
    advanceMarketFavor({ ...offer, at: "packing-station" }),
    undefined,
  );
  for (const invalid of [
    { version: 1, stage: "carrying", acceptedDay: 0 },
    { version: 1, stage: "helped", acceptedDay: 3, helpedDay: 2 },
    { version: 2, stage: "accepted", acceptedDay: 3 },
    { version: 1, stage: "declined", acceptedDay: 3, helpedDay: 3 },
  ])
    assert.equal(decodeMarketFavor(invalid), undefined);
  const tooEarly: MarketFavor = {
    version: 1,
    stage: "accepted",
    acceptedDay: 4,
  };
  assert.equal(
    advanceMarketFavor({
      ...base,
      record: tooEarly,
      at: "packing-station",
      action: "pick-tape",
    }),
    undefined,
  );
});

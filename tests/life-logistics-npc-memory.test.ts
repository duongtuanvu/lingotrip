import assert from "node:assert/strict";
import test from "node:test";
import {
  createLifeClock,
  LIFE_MINUTES_PER_DAY,
} from "../packages/core/life-clock.ts";
import { readLifeLogisticsNpcMemory } from "../packages/core/life-npc-memory.ts";
const scope = {
  mode: "life",
  destination: "china",
  world: "market",
  role: "logistics",
  npc: "sun",
};
const time = (day: number) =>
  createLifeClock((day - 1) * LIFE_MINUTES_PER_DAY + 480);
const id = (day: number) => `life-wage-logistics-day-${day}`;
const ledger = (
  entries: readonly (readonly [string, number])[],
  openingFen = 0,
) => {
  let fen = openingFen;
  const wallet = entries.map(([id, deltaFen]) => ({
    id,
    deltaFen,
    afterFen: (fen += deltaFen),
  }));
  return {
    version: 1,
    journey: "beijing",
    openingFen,
    fen,
    lines: [],
    wallet,
    applied: entries.map(([id]) => id),
  };
};
const view = (inventory: unknown, day = 8) =>
  readLifeLogisticsNpcMemory(scope, inventory, time(day));
const fact = (day: number) => ({
  id: "market-first-paid-handoff",
  npc: "sun",
  firstWorkDay: day,
  relationship: "work-acquaintance",
});

test("memory is tied to the exact entity and role, after a canonical day passes", () => {
  const good = ledger([[id(1), 600]]);
  assert.equal(view(good, 1), undefined);
  assert.deepEqual(view(good, 3), fact(1));
  for (const bad of [
    { mode: "travel" },
    { destination: "uk" },
    { world: "hotel" },
    { role: "office" },
    { npc: "wang" },
  ])
    assert.equal(
      readLifeLogisticsNpcMemory({ ...scope, ...bad }, good, time(3)),
      undefined,
    );
  assert.equal(
    readLifeLogisticsNpcMemory(scope, good, {
      version: 2,
      elapsedMinutes: 9999,
    }),
    undefined,
  );
});
test("rejects wrong amounts, unknown/future shifts, and malformed or duplicate receipts", () => {
  for (const entries of [
    [[id(1), 599]],
    [[id(6), 600]],
    [[id(7), 600]],
    [[id(9), 600]],
    [["life-wage-hotel-day-1", 600]],
    [["life-wage-logistics-day-01", 600]],
    [
      [id(1), 600],
      [id(1), 600],
    ],
  ] as const)
    assert.equal(view(ledger(entries)), undefined);
  assert.equal(view(ledger([[id(1), 600]], 100)), undefined);
  const malformed = ledger([[id(1), 600]]);
  malformed.wallet[0].afterFen = 599;
  assert.equal(view(malformed), undefined);
});
test("the minimum legal day is stable as more verified shifts are added", () => {
  assert.deepEqual(
    view(
      ledger([
        [id(5), 600],
        [id(2), 600],
      ]),
    ),
    fact(2),
  );
  assert.deepEqual(
    view(
      ledger([
        [id(5), 600],
        [id(2), 600],
        [id(8), 600],
        [id(10), 600],
      ]),
      12,
    ),
    fact(2),
  );
});

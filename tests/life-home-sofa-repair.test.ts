import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import { readLifeHomeMeal } from "../packages/core/life-home-meal.ts";
import { readHomePlant } from "../packages/core/life-home-plant-ownership.ts";
import {
  confirmHomeSofaRepair,
  homeSofaRepair,
  inspectHomeSofaRepair,
  planHomeSofaRepair,
} from "../packages/core/life-home-sofa-repair.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import { lifeHome } from "../packages/core/life-worlds.ts";

const home = { mode: "life", destination: "china", world: lifeHome.world };
const lease = "life-expense-apartment-lease-d1";
const time = createLifeClock(480);
const checkout = createLifeClock(14 * 1440 + 720);
const rental: InventoryState = {
  version: 1,
  journey: "beijing",
  openingFen: 0,
  fen: 6500,
  applied: ["life-wage-test", lease],
  wallet: [
    { id: "life-wage-test", afterFen: 10000, deltaFen: 10000 },
    { id: lease, afterFen: 6500, deltaFen: -3500 },
  ],
  lines: [],
};
const quote = { expectedLeaseId: lease, expectedRevision: 2 };

test("records one no-cost repair and retains it after save/reload and checkout", () => {
  const before = JSON.stringify(rental);
  assert.deepEqual(inspectHomeSofaRepair(home, rental, time), {
    repaired: false,
    quote,
  });
  assert.deepEqual(planHomeSofaRepair(home, rental, time), quote);
  const result = confirmHomeSofaRepair(home, rental, time, quote);
  assert.ok(result.ok && result.applied);
  assert.deepEqual(result.state, {
    ...rental,
    applied: [...rental.applied, homeSofaRepair.id],
  });
  assert.equal(JSON.stringify(rental), before);
  const restored = JSON.parse(JSON.stringify(result.state));
  assert.deepEqual(inspectHomeSofaRepair(home, restored, checkout), {
    repaired: true,
  });
  assert.deepEqual(confirmHomeSofaRepair(home, restored, time, quote), {
    ok: true,
    applied: false,
    state: restored,
  });
  assert.equal(planHomeSofaRepair(home, restored, time), undefined);
  assert.deepEqual(confirmHomeSofaRepair(home, restored, checkout, quote), {
    ok: false,
    reason: "changed",
  });
});

test("preserves a served meal, the planter's absolute-index markers, and every financial field", () => {
  const plant = "j04-plant-v1-buy";
  const livedIn = {
    ...rental,
    fen: 5700,
    wallet: [...rental.wallet, { id: plant, afterFen: 5700, deltaFen: -800 }],
    applied: [
      ...rental.applied,
      plant,
      "j04-plant-v1-r3-kitchen-edge",
      "j02-meal-v1-te-r4-prep",
      "j02-meal-v1-te-r4-cook",
      "j02-meal-v1-te-r4-serve",
      "j04-plant-v1-r7-kitchen-wall",
    ],
  };
  const before = JSON.stringify(livedIn);
  const approval = planHomeSofaRepair(home, livedIn, time);
  assert.ok(approval);
  const result = confirmHomeSofaRepair(home, livedIn, time, approval);
  assert.ok(result.ok && result.applied);
  assert.deepEqual(result.state, {
    ...livedIn,
    applied: [...livedIn.applied, homeSofaRepair.id],
  });
  assert.deepEqual(readLifeHomeMeal(home, result.state), {
    current: { base: 4, stage: "served" },
  });
  assert.deepEqual(readHomePlant(home, result.state), {
    owned: true,
    slot: "kitchen-wall",
  });
  assert.equal(JSON.stringify(livedIn), before);
});

test("rejects non-Life scope, expired stay and stale wallet quote", () => {
  const travel = { ...home, mode: "travel" };
  const stale = { ...rental, applied: [...rental.applied, "other-activity"] };
  assert.equal(inspectHomeSofaRepair(travel, rental, time), undefined);
  assert.equal(planHomeSofaRepair(home, rental, checkout), undefined);
  assert.deepEqual(confirmHomeSofaRepair(travel, rental, time, quote), {
    ok: false,
    reason: "invalid",
  });
  assert.deepEqual(confirmHomeSofaRepair(home, rental, checkout, quote), {
    ok: false,
    reason: "changed",
  });
  assert.deepEqual(confirmHomeSofaRepair(home, stale, time, quote), {
    ok: false,
    reason: "changed",
  });
});

test("invalid journals fail closed and repair refuses to consume reserved meal slots", () => {
  const almostFull = {
    ...rental,
    applied: [
      ...rental.applied,
      ...Array.from({ length: 4089 }, (_, i) => `fixture-prior-${i}`),
      "j02-meal-v1-te-r4091-prep",
    ],
  };
  assert.deepEqual(inspectHomeSofaRepair(home, almostFull, time), {
    repaired: false,
  });
  assert.deepEqual(
    confirmHomeSofaRepair(home, almostFull, time, {
      ...quote,
      expectedRevision: almostFull.applied.length,
    }),
    { ok: false, reason: "capacity" },
  );
  for (const malformed of [
    { ...rental, applied: [...rental.applied, "j04-repair-v2-sofa"] },
    { ...rental, applied: [...rental.applied, "j02-meal-v1-te-r2-serve"] },
    {
      ...rental,
      applied: [...rental.applied, homeSofaRepair.id],
      fen: 6499,
      wallet: [
        ...rental.wallet,
        { id: homeSofaRepair.id, afterFen: 6499, deltaFen: -1 },
      ],
    },
  ]) {
    assert.equal(inspectHomeSofaRepair(home, malformed, time), undefined);
    assert.deepEqual(confirmHomeSofaRepair(home, malformed, time, quote), {
      ok: false,
      reason: "invalid",
    });
  }
});

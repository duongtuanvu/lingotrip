import assert from "node:assert/strict";
import test from "node:test";
import type { InventoryState } from "../packages/core/inventory.ts";
import { apartmentLease } from "../packages/core/life-apartment-lease.ts";
import {
  createLifeClock,
  LIFE_MINUTES_PER_DAY,
} from "../packages/core/life-clock.ts";
import {
  confirmLifeHomeCleaning,
  LIFE_HOME_CLEANING_MINUTES,
  planLifeHomeCleaning,
} from "../packages/core/life-home-cleaning.ts";
import { readLifeHomeMeal } from "../packages/core/life-home-meal.ts";
import { lifeHome } from "../packages/core/life-worlds.ts";

const home = { mode: "life", destination: "china", world: lifeHome.world };
const clock = createLifeClock(480);
const lease = "life-expense-apartment-lease-d1";
const inventory: InventoryState = {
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

const mealSteps = ["prep", "cook", "serve", "eat", "clean"];
const stages = ["prepped", "cooked", "served", "eaten", "cleaned"];
const atMeal = (step: number): InventoryState => ({
  ...inventory,
  applied: [
    ...inventory.applied,
    ...mealSteps.slice(0, step).map((action) => `j02-meal-v1-te-r2-${action}`),
  ],
});

function quote() {
  const result = planLifeHomeCleaning(home, inventory, clock);
  assert.ok(result.ok);
  return result.terms;
}

test("optional table cleaning advances the canonical clock without editing the wallet or journal", () => {
  const before = structuredClone(inventory);
  const terms = quote();
  assert.deepEqual(terms, {
    action: "clean-table",
    leaseId: lease,
    before: 480,
    after: 485,
  });
  assert.equal(LIFE_HOME_CLEANING_MINUTES, 5);
  const result = confirmLifeHomeCleaning(home, inventory, clock, terms);
  assert.deepEqual(result, { ok: true, clock: createLifeClock(485) });
  assert.deepEqual(inventory, before);
  assert.deepEqual(clock, createLifeClock(480));
});

for (const [index, stage] of stages.entries()) {
  test(`the ${stage} meal stage ${stage === "served" || stage === "eaten" ? "blocks" : "permits"} table cleaning without mutating the meal`, () => {
    const state = atMeal(index + 1);
    const before = structuredClone(state);
    assert.equal(readLifeHomeMeal(home, state)?.current?.stage, stage);
    const result = planLifeHomeCleaning(home, state, clock);
    const confirmed = confirmLifeHomeCleaning(home, state, clock, quote());
    if (stage === "served" || stage === "eaten") {
      assert.deepEqual(result, { ok: false, reason: "table-occupied" });
      assert.deepEqual(confirmed, result);
    } else {
      assert.ok(result.ok);
      assert.deepEqual(confirmed, { ok: true, clock: createLifeClock(485) });
    }
    assert.deepEqual(state, before);
  });
}

test("an invalid journal, other mode, another location and unleased inventory are unavailable", () => {
  const unavailable = { ok: false, reason: "unavailable" };
  const corrupted = {
    ...inventory,
    applied: [...inventory.applied, "j02-meal-v1-te-r2-serve"],
  };
  assert.equal(readLifeHomeMeal(home, corrupted), undefined);
  assert.deepEqual(planLifeHomeCleaning(home, corrupted, clock), unavailable);
  assert.deepEqual(
    confirmLifeHomeCleaning(home, corrupted, clock, quote()),
    unavailable,
  );
  assert.deepEqual(
    planLifeHomeCleaning({ ...home, mode: "legacy" }, inventory, clock),
    unavailable,
  );
  assert.deepEqual(
    planLifeHomeCleaning({ ...home, world: "market" }, inventory, clock),
    unavailable,
  );
  assert.deepEqual(
    planLifeHomeCleaning(
      home,
      {
        ...inventory,
        applied: inventory.applied.slice(0, 1),
        wallet: inventory.wallet.slice(0, 1),
        fen: 10000,
      },
      clock,
    ),
    unavailable,
  );
});

test("cleaning cannot reach or cross checkout; an expired quote cannot be confirmed", () => {
  const checkout =
    apartmentLease.nights * LIFE_MINUTES_PER_DAY +
    apartmentLease.checkoutMinute;
  const last = planLifeHomeCleaning(
    home,
    inventory,
    createLifeClock(checkout - 6),
  );
  assert.ok(last.ok);
  assert.equal(last.terms.after, checkout - 1);
  for (const minute of [checkout - 5, checkout - 4, checkout, checkout + 1]) {
    const now = createLifeClock(minute);
    const unavailable = { ok: false, reason: "unavailable" };
    assert.deepEqual(planLifeHomeCleaning(home, inventory, now), unavailable);
    assert.deepEqual(
      confirmLifeHomeCleaning(home, inventory, now, last.terms),
      unavailable,
    );
  }
});

test("stale time, wrong action, lease and duration are rejected", () => {
  const terms = quote();
  const changed = { ok: false, reason: "changed" };
  assert.deepEqual(
    confirmLifeHomeCleaning(home, inventory, createLifeClock(485), terms),
    changed,
  );
  assert.deepEqual(
    confirmLifeHomeCleaning(home, inventory, clock, {
      ...terms,
      after: terms.after + 1,
    }),
    changed,
  );
  assert.deepEqual(
    confirmLifeHomeCleaning(home, inventory, clock, {
      ...terms,
      leaseId: "life-expense-apartment-lease-d2",
    }),
    changed,
  );
  const rinse = { ...terms, action: "rinse" } as unknown as typeof terms;
  assert.deepEqual(
    confirmLifeHomeCleaning(home, inventory, clock, rinse),
    changed,
  );
});

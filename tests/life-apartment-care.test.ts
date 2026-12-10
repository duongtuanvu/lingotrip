import assert from "node:assert/strict";
import test from "node:test";
import {
  confirmHomeCare,
  homeCareActions,
  quoteHomeCare,
} from "../packages/core/life-apartment-care.ts";
import {
  createLifeClock,
  LIFE_MINUTES_PER_DAY,
} from "../packages/core/life-clock.ts";
import { lifeHome } from "../packages/core/life-worlds.ts";
import type { InventoryState } from "../packages/core/inventory.ts";

const scope = { mode: "life", destination: "china", world: lifeHome.world };
const lease = "life-expense-apartment-lease-d1";
const inventory: InventoryState = {
  version: 1,
  journey: "beijing",
  openingFen: 0,
  fen: 6500,
  wallet: [
    { id: "life-wage-care-fixture", deltaFen: 10000, afterFen: 10000 },
    { id: lease, deltaFen: -3500, afterFen: 6500 },
  ],
  applied: ["life-wage-care-fixture", lease],
  lines: [],
};

test("optional care advances exactly the approved time while keeping clock input and wallet untouched", () => {
  const clock = createLifeClock(480);
  const before = structuredClone(inventory);
  for (const [action, minutes] of [
    ["wash", 5],
    ["shower", 15],
  ] as const) {
    assert.equal(homeCareActions[action].privacy, "closed-door");
    const offer = quoteHomeCare(scope, inventory, clock, action);
    assert.deepEqual(offer, {
      action,
      leaseId: lease,
      before: 480,
      after: 480 + minutes,
    });
    assert.ok(offer);
    assert.deepEqual(confirmHomeCare(scope, inventory, clock, offer), {
      ok: true,
      clock: createLifeClock(480 + minutes),
    });
  }
  assert.equal(clock.elapsedMinutes, 480);
  assert.deepEqual(inventory, before);
});

test("care is unavailable outside a current stay and cannot take the clock to checkout", () => {
  const checkout = 14 * LIFE_MINUTES_PER_DAY + 720;
  assert.equal(
    quoteHomeCare(scope, inventory, createLifeClock(checkout - 15), "shower"),
    undefined,
  );
  assert.equal(
    quoteHomeCare(scope, inventory, createLifeClock(checkout - 14), "shower"),
    undefined,
  );
  assert.ok(
    quoteHomeCare(scope, inventory, createLifeClock(checkout - 16), "shower"),
  );
  const clock = createLifeClock(480);
  assert.equal(
    quoteHomeCare({ ...scope, mode: "travel" }, inventory, clock, "wash"),
    undefined,
  );
  assert.equal(
    quoteHomeCare({ ...scope, world: "market" }, inventory, clock, "wash"),
    undefined,
  );
  assert.equal(quoteHomeCare(scope, inventory, clock, "__proto__"), undefined);
  assert.equal(
    quoteHomeCare(scope, { ...inventory, wallet: [] }, clock, "wash"),
    undefined,
  );
});

test("an old prompt, different tenancy or altered duration cannot commit the candidate", () => {
  const clock = createLifeClock(480);
  const offer = quoteHomeCare(scope, inventory, clock, "shower")!;
  assert.deepEqual(
    confirmHomeCare(scope, inventory, createLifeClock(481), offer),
    { ok: false, reason: "changed" },
  );
  assert.deepEqual(
    confirmHomeCare(scope, inventory, clock, {
      ...offer,
      leaseId: "life-expense-apartment-lease-d2",
    }),
    { ok: false, reason: "changed" },
  );
  assert.deepEqual(
    confirmHomeCare(scope, inventory, clock, { ...offer, after: 499 }),
    { ok: false, reason: "changed" },
  );
});

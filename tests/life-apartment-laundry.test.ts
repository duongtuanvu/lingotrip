import assert from "node:assert/strict";
import test from "node:test";
import {
  quoteHomeLaundry,
  confirmHomeLaundry,
} from "../packages/core/life-apartment-laundry.ts";
import { quoteHomeCare } from "../packages/core/life-apartment-care.ts";
import {
  createLifeClock,
  LIFE_MINUTES_PER_DAY,
} from "../packages/core/life-clock.ts";
import { lifeHome } from "../packages/core/life-worlds.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
const scope = { mode: "life", destination: "china", world: lifeHome.world };
const lease = "life-expense-apartment-lease-d1";
const bag: InventoryState = {
  version: 1,
  journey: "beijing",
  fen: 0,
  openingFen: 0,
  wallet: [
    { id: "life-wage-test", deltaFen: 3500, afterFen: 3500 },
    { id: lease, deltaFen: -3500, afterFen: 0 },
  ],
  applied: ["life-wage-test", lease],
  lines: [],
};

test("laundry is optional and advances twenty minutes without manipulating care or owned items", () => {
  const clock = createLifeClock(480);
  const owned = structuredClone(bag);
  const approved = quoteHomeLaundry(scope, bag, clock)!;
  assert.deepEqual(approved, {
    leaseId: lease,
    before: 480,
    after: 500,
    action: "wash-and-hang",
  });
  assert.deepEqual(confirmHomeLaundry(scope, bag, clock, approved), {
    ok: true,
    clock: createLifeClock(500),
  });
  assert.equal(quoteHomeCare(scope, bag, clock, approved.action), undefined);
  assert.deepEqual(bag, owned);
});
test("laundry offers cannot cross checkout and stale or changed terms cannot write a new clock", () => {
  const checkout = 14 * LIFE_MINUTES_PER_DAY + 720;
  const clock = createLifeClock(checkout - 21);
  const approved = quoteHomeLaundry(scope, bag, clock)!;
  assert.equal(approved.after, checkout - 1);
  assert.equal(
    quoteHomeLaundry(scope, bag, createLifeClock(checkout - 20)),
    undefined,
  );
  assert.equal(
    quoteHomeLaundry({ ...scope, world: "market" }, bag, clock),
    undefined,
  );
  assert.deepEqual(
    confirmHomeLaundry(scope, bag, clock, { ...approved, after: checkout }),
    { ok: false, reason: "changed" },
  );
  assert.deepEqual(
    confirmHomeLaundry(scope, bag, createLifeClock(checkout - 20), approved),
    { ok: false, reason: "unavailable" },
  );
});

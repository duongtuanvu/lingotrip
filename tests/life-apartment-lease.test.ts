import assert from "node:assert/strict";
import test from "node:test";
import {
  apartmentRest,
  confirmApartmentLease,
  quoteApartmentLease,
  readApartmentLease,
} from "../packages/core/life-apartment-lease.ts";
import {
  createLifeClock,
  LIFE_MINUTES_PER_DAY,
} from "../packages/core/life-clock.ts";
import {
  transactInventory,
  type InventoryState,
} from "../packages/core/inventory.ts";
import { lifeHome } from "../packages/core/life-worlds.ts";

const scope = { destination: "china", world: lifeHome.world } as const;
const at = (d: number, h: number, m = 0) =>
  createLifeClock((d - 1) * LIFE_MINUTES_PER_DAY + h * 60 + m);
const zero: InventoryState = {
  version: 1,
  journey: "beijing",
  openingFen: 0,
  fen: 0,
  wallet: [],
  applied: [],
  lines: [],
};
function funds(fen: number) {
  const result = transactInventory(zero, {
    type: "credit",
    id: "life-wage-test",
    fen,
  });
  assert(result.ok);
  return result.state;
}
test("rent is a single simulated debit and entitlement ends at noon, without renewal", () => {
  const initial = funds(4800);
  const offer = quoteApartmentLease(scope, initial, at(3, 16));
  assert(offer);
  assert.equal(offer.checkoutDay, 17);
  assert.equal(readApartmentLease(scope, initial, at(3, 16)), undefined);
  const done = confirmApartmentLease(scope, initial, at(3, 16), offer);
  assert(done.ok);
  assert.equal(done.state.fen, 1300);
  const reloaded = JSON.parse(JSON.stringify(done.state));
  assert.deepEqual(confirmApartmentLease(scope, reloaded, at(3, 16), offer), {
    ok: false,
    reason: "duplicate",
  });
  assert.equal(quoteApartmentLease(scope, reloaded, at(16, 12)), undefined);
  assert.deepEqual(apartmentRest(scope, reloaded, at(16, 18)), at(17, 8));
  assert(readApartmentLease(scope, reloaded, at(17, 11, 59)));
  assert.equal(apartmentRest(scope, reloaded, at(17, 11, 59)), undefined);
  assert.equal(readApartmentLease(scope, reloaded, at(17, 12)), undefined);
  assert.equal(reloaded.fen, 1300);
});
test("missing or insufficient money, stale quotes, wrong location and overflow fail closed", () => {
  const initial = funds(2200),
    time = at(3, 16);
  const quote = quoteApartmentLease(scope, initial, time)!;
  assert.deepEqual(confirmApartmentLease(scope, initial, time, quote), {
    ok: false,
    reason: "balance",
  });
  assert.deepEqual(confirmApartmentLease(scope, initial, at(4, 0), quote), {
    ok: false,
    reason: "changed",
  });
  assert.deepEqual(
    confirmApartmentLease(scope, funds(4200), time, {
      ...quote,
      checkoutDay: 18,
    }),
    { ok: false, reason: "changed" },
  );
  assert.deepEqual(
    confirmApartmentLease({ ...scope, world: "hotel" }, initial, time, quote),
    { ok: false, reason: "invalid" },
  );
  assert.equal(
    quoteApartmentLease({ ...scope, destination: "uk" }, initial, time),
    undefined,
  );
  assert.equal(apartmentRest(scope, initial, time), undefined);
  assert.equal(
    quoteApartmentLease(
      scope,
      initial,
      createLifeClock(Number.MAX_SAFE_INTEGER),
    ),
    undefined,
  );
});

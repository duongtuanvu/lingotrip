import assert from "node:assert/strict";
import { test } from "node:test";
import {
  readApartmentRenewal,
  quoteApartmentRenewal,
  confirmApartmentRenewal,
} from "../packages/core/life-apartment-renewal.ts";
import {
  apartmentRest,
  confirmApartmentLease,
  quoteApartmentLease,
  readApartmentLease,
} from "../packages/core/life-apartment-lease.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import { lifeHome } from "../packages/core/life-worlds.ts";
import {
  transactInventory,
  type InventoryState,
} from "../packages/core/inventory.ts";

const home = { destination: "china", world: lifeHome.world } as const;
const noonCheckout = 14 * 1440 + 720;
const inWindow = createLifeClock(noonCheckout - 3 * 1440);
const quoteClock = createLifeClock(noonCheckout - 60);
const empty: InventoryState = {
  version: 1,
  journey: "beijing",
  openingFen: 0,
  fen: 0,
  wallet: [],
  applied: [],
  lines: [],
};

function startLease(funds = 10000) {
  const wage = transactInventory(empty, {
    id: "life-wage-first",
    type: "credit",
    fen: funds,
  });
  assert.ok(wage.ok);
  const started = createLifeClock();
  const quote = quoteApartmentLease(home, wage.state, started);
  assert.ok(quote);
  const result = confirmApartmentLease(home, wage.state, started, quote);
  assert.ok(result.ok);
  return result.state;
}
function renew(state = startLease(), clock = quoteClock) {
  const quote = quoteApartmentRenewal(home, state, clock);
  assert.ok(quote);
  const result = confirmApartmentRenewal(home, state, clock, quote);
  assert.ok(result.ok);
  return { state: result.state, quote };
}

test("renewal is explicitly offered in the last 72 hours and never after expiry", () => {
  const state = startLease();
  assert.equal(
    readApartmentRenewal(
      home,
      state,
      createLifeClock(inWindow.elapsedMinutes - 1),
    ).state,
    "too-early",
  );
  assert.equal(readApartmentRenewal(home, state, inWindow).state, "available");
  assert.equal(
    readApartmentRenewal(home, state, createLifeClock(noonCheckout - 1)).state,
    "available",
  );
  assert.equal(
    readApartmentRenewal(home, state, createLifeClock(noonCheckout)).state,
    "no-active-lease",
  );
  assert.equal(
    readApartmentRenewal(home, startLease(6999), inWindow).state,
    "insufficient-funds",
  );
});

test("prepay costs exactly 3500 fen, preserves wage and old rent, and changes lease exactly at noon", () => {
  const before = startLease();
  const { state, quote } = renew(before);
  assert.equal(quote.id, "life-expense-apartment-lease-d15");
  assert.equal(quote.checkoutDay, 29);
  assert.deepEqual(state.wallet, [
    ...before.wallet,
    { id: quote.id, deltaFen: -3500, afterFen: 3000 },
  ]);
  assert.deepEqual(
    readApartmentLease(home, state, createLifeClock(noonCheckout - 1)),
    { id: "life-expense-apartment-lease-d1", startDay: 1, checkoutDay: 15 },
  );
  assert.deepEqual(
    readApartmentLease(home, state, createLifeClock(noonCheckout)),
    { id: quote.id, startDay: 15, checkoutDay: 29 },
  );
  assert.ok(apartmentRest(home, state, createLifeClock(noonCheckout)));
  assert.equal(
    readApartmentRenewal(home, state, quoteClock).state,
    "already-renewed",
  );
  assert.deepEqual(confirmApartmentRenewal(home, state, quoteClock, quote), {
    ok: false,
    reason: "duplicate",
  });
  assert.equal(
    readApartmentLease(home, state, createLifeClock(28 * 1440 + 720)),
    undefined,
  );
});

test("another complete lease can be prepaid when its own near-expiry window begins", () => {
  const initial = renew(startLease(14000)).state;
  const next = renew(initial, createLifeClock(28 * 1440)).state;
  assert.deepEqual(next.wallet.at(-1), {
    id: "life-expense-apartment-lease-d29",
    deltaFen: -3500,
    afterFen: 3500,
  });
  assert.equal(
    readApartmentLease(home, next, createLifeClock(28 * 1440 + 719))?.startDay,
    15,
  );
  assert.equal(
    readApartmentLease(home, next, createLifeClock(28 * 1440 + 720))?.startDay,
    29,
  );
});

test("no quote for corrupted, overlapping, poisoned or unbounded lease evidence", () => {
  for (const [id, fen] of [
    ["life-expense-apartment-lease-d2", 3500],
    ["life-expense-apartment-lease-d15", 1],
    ["life-expense-apartment-lease-d30", 3500],
    ["life-expense-apartment-lease-d9999999999999", 3500],
  ] as const) {
    const ledger = transactInventory(startLease(), { id, fen, type: "debit" });
    assert.ok(ledger.ok);
    assert.equal(
      readApartmentRenewal(home, ledger.state, inWindow).state,
      "invalid",
    );
  }
  const state = startLease();
  assert.equal(
    readApartmentRenewal(
      home,
      {
        ...state,
        applied: [...state.applied, "life-expense-apartment-lease-d15"],
      },
      inWindow,
    ).state,
    "invalid",
  );
  assert.equal(
    readApartmentRenewal({ ...home, world: "market" }, state, inWindow).state,
    "invalid",
  );
});

test("confirm rejects stale clock, different equal-revision wallet and changed terms", () => {
  const state = startLease();
  const quote = quoteApartmentRenewal(home, state, quoteClock);
  assert.ok(quote);
  const replaced = {
    ...state,
    applied: ["life-wage-other", state.applied[1]],
    wallet: [{ ...state.wallet[0], id: "life-wage-other" }, state.wallet[1]],
  };
  for (const result of [
    confirmApartmentRenewal(
      home,
      state,
      createLifeClock(quoteClock.elapsedMinutes + 1),
      quote,
    ),
    confirmApartmentRenewal(home, replaced, quoteClock, quote),
    confirmApartmentRenewal(home, state, quoteClock, {
      ...quote,
      checkoutDay: 30,
    }),
  ])
    assert.deepEqual(result, { ok: false, reason: "changed" });
});

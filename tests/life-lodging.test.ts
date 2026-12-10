import assert from "node:assert/strict";
import test from "node:test";
import {
  createLifeClock,
  LIFE_MINUTES_PER_DAY,
} from "../packages/core/life-clock.ts";
import { type InventoryState } from "../packages/core/inventory.ts";
import {
  confirmLifeLodging,
  getLifeLodgingOffer,
  getLifeLodgingRest,
  readLifeLodging,
} from "../packages/core/life-lodging.ts";
import { postLifeWalletEntry } from "../packages/core/life-wallet.ts";

const desk = {
  mode: "life",
  destination: "china",
  world: "hotel",
  entity: "front-desk",
};
const bed = { ...desk, world: "hotel-guest-room", entity: "guest-room-bed" };
const empty: InventoryState = {
  version: 1,
  journey: "beijing",
  fen: 0,
  openingFen: 0,
  wallet: [],
  applied: [],
  lines: [],
};
const at = (day: number, hour: number, minute = 0) =>
  createLifeClock((day - 1) * LIFE_MINUTES_PER_DAY + hour * 60 + minute);
const evening = at(3, 18);

function funded(amountFen: number) {
  const result = postLifeWalletEntry("china", empty, {
    kind: "wage",
    shiftId: "test-shift",
    amountFen,
  });
  assert(result.ok);
  return result.state;
}

test("one explicit booking of one temporary night debits 500 fen, not a quote", () => {
  const initial = funded(800);
  const before = structuredClone(initial);
  const offer = getLifeLodgingOffer(desk, initial, evening);
  assert(offer);
  assert.equal(offer.priceFen, 500);
  assert.equal(offer.orderId, "life-expense-hotel-night-d3");
  assert.equal(readLifeLodging(desk, initial, evening), undefined);
  assert.deepEqual(initial, before);
  const result = confirmLifeLodging(desk, initial, evening, offer);
  assert(result.ok);
  assert.equal(result.state.fen, 300);
  assert.deepEqual(result.state.lines, []);
  assert.deepEqual(result.state.wallet.at(-1), {
    id: "life-expense-hotel-night-d3",
    deltaFen: -500,
    afterFen: 300,
  });
  assert.deepEqual(initial, before);
});

test("replay and overlap do not debit; after checkout a new night is an explicit booking", () => {
  const initial = funded(1300);
  const offer = getLifeLodgingOffer(desk, initial, evening)!;
  const result = confirmLifeLodging(desk, initial, evening, offer);
  assert(result.ok);
  const reloaded = JSON.parse(JSON.stringify(result.state));
  assert.deepEqual(confirmLifeLodging(desk, reloaded, evening, offer), {
    ok: false,
    reason: "duplicate",
  });
  assert.deepEqual(readLifeLodging(bed, reloaded, at(4, 11, 59)), result.stay);
  assert.equal(getLifeLodgingOffer(desk, reloaded, at(4, 11, 59)), undefined);
  assert.deepEqual(
    confirmLifeLodging(desk, reloaded, at(4, 11, 59), {
      orderId: "life-expense-hotel-night-d4",
      day: 4,
      expectedRevision: result.state.applied.length,
      priceFen: 500,
    }),
    { ok: false, reason: "active-stay" },
  );
  const checkout = at(4, 12);
  assert.equal(readLifeLodging(bed, reloaded, checkout), undefined);
  assert.equal(reloaded.fen, 800);
  const newOffer = getLifeLodgingOffer(desk, reloaded, checkout)!;
  const next = confirmLifeLodging(desk, reloaded, checkout, newOffer);
  assert(next.ok);
  assert.notEqual(newOffer.orderId, offer.orderId);
  assert.equal(next.state.fen, 300);
});

test("only the room bed and active stay can advance once to next morning", () => {
  const initial = funded(500);
  assert.equal(getLifeLodgingRest(bed, initial, evening), undefined);
  const result = confirmLifeLodging(
    desk,
    initial,
    evening,
    getLifeLodgingOffer(desk, initial, evening),
  );
  assert(result.ok);
  const snapshot = structuredClone(result.state);
  const morning = getLifeLodgingRest(bed, result.state, evening);
  assert.deepEqual(morning, at(4, 8));
  assert.equal(getLifeLodgingRest(bed, result.state, morning), undefined);
  assert.equal(getLifeLodgingRest(bed, result.state, at(4, 12)), undefined);
  assert.equal(getLifeLodgingRest(desk, result.state, evening), undefined);
  assert.equal(
    getLifeLodgingRest(
      { ...bed, entity: "guest-room-lamp" },
      result.state,
      evening,
    ),
    undefined,
  );
  assert.deepEqual(result.state, snapshot);
});

test("funds, stale quotes, unsupported contexts and horizon are fail-closed", () => {
  const poor = funded(499);
  const quote = getLifeLodgingOffer(desk, poor, evening)!;
  assert.deepEqual(confirmLifeLodging(desk, poor, evening, quote), {
    ok: false,
    reason: "balance",
  });
  assert.deepEqual(
    confirmLifeLodging(desk, poor, evening, { ...quote, priceFen: 1 }),
    { ok: false, reason: "invalid" },
  );
  assert.deepEqual(confirmLifeLodging(desk, poor, at(4, 0), quote), {
    ok: false,
    reason: "changed",
  });
  const later = postLifeWalletEntry("china", poor, {
    kind: "wage",
    shiftId: "later",
    amountFen: 800,
  });
  assert(later.ok);
  assert.deepEqual(confirmLifeLodging(desk, later.state, evening, quote), {
    ok: false,
    reason: "changed",
  });
  assert.equal(
    getLifeLodgingOffer(desk, poor, createLifeClock(Number.MAX_SAFE_INTEGER)),
    undefined,
  );
  assert.equal(
    getLifeLodgingOffer(desk, poor, { version: 2, elapsedMinutes: 0 }),
    undefined,
  );
  for (const context of [
    bed,
    { ...desk, mode: "travel" },
    { ...desk, destination: "uk" },
    { ...desk, entity: "rate-display" },
  ])
    assert.equal(getLifeLodgingOffer(context, poor, evening), undefined);
});

test("seven nights cost 2800 fen and cannot overlap, replay or renew themselves", () => {
  const initial = funded(4800);
  const offer = getLifeLodgingOffer(desk, initial, evening, "week");
  assert(offer);
  assert.equal(offer.priceFen, 2800);
  assert.equal(offer.orderId, "life-expense-hotel-week-d3");
  assert.deepEqual(
    confirmLifeLodging(desk, initial, evening, { ...offer, priceFen: 500 }),
    { ok: false, reason: "invalid" },
  );
  const result = confirmLifeLodging(desk, initial, evening, offer);
  assert(result.ok);
  assert.equal(result.state.fen, 2000);
  assert.equal(result.stay.checkoutDay, 10);
  assert.deepEqual(confirmLifeLodging(desk, result.state, evening, offer), {
    ok: false,
    reason: "duplicate",
  });
  const reloaded = JSON.parse(JSON.stringify(result.state));
  const later = at(9, 18);
  assert.deepEqual(getLifeLodgingRest(bed, reloaded, later), at(10, 8));
  assert.equal(getLifeLodgingRest(bed, reloaded, at(10, 8)), undefined);
  assert.equal(getLifeLodgingOffer(desk, reloaded, at(10, 11, 59)), undefined);
  assert.equal(readLifeLodging(bed, reloaded, at(10, 12)), undefined);
  assert.equal(getLifeLodgingOffer(desk, reloaded, at(10, 12))?.priceFen, 500);
  assert.deepEqual(reloaded, result.state);
});

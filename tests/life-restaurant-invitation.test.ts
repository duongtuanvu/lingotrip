import assert from "node:assert/strict";
import test from "node:test";
import {
  createLifeClock,
  LIFE_MINUTES_PER_DAY,
} from "../packages/core/life-clock.ts";
import {
  advanceMarketAppointment,
  marketAppointment,
  type MarketAppointmentInput,
} from "../packages/core/life-market-appointment.ts";
import {
  advanceLifeRestaurantInvitation,
  decodeLifeRestaurantInvitation,
  readLifeRestaurantInvitation,
  restaurantInvitation,
  type RestaurantInvitationOffer,
} from "../packages/core/life-restaurant-invitation.ts";

const market = {
  mode: "life",
  destination: "china",
  world: "market",
  role: "logistics",
  preview: true,
};
const restaurant = { ...market, world: "restaurant" };
const clock = (day: number, minute: number) =>
  createLifeClock((day - 1) * LIFE_MINUTES_PER_DAY + minute);
const context = (): MarketAppointmentInput => ({
  scope: market,
  clock: clock(2, 700),
  memory: {
    id: "market-first-paid-handoff",
    npc: "sun",
    firstWorkDay: 1,
    relationship: "work-acquaintance",
  },
  record: null,
});
const scheduled = () =>
  advanceMarketAppointment(context(), { type: "accept", day: 2, slot: 735 })!;
function met(day = 2, minute = 740) {
  const before: MarketAppointmentInput = {
    ...context(),
    clock: clock(2, 735),
    record: scheduled(),
    player: marketAppointment.player,
    actor: {
      id: "sun",
      world: "market",
      at: marketAppointment.actor,
      settled: true,
    },
  };
  const result = advanceMarketAppointment(before, {
    type: "meet",
    day: 2,
    expectedSlot: 735,
  });
  assert.equal(result?.stage, "met");
  return { ...before, record: result!, clock: clock(day, minute) };
}
function offered(input = met()): RestaurantInvitationOffer {
  const view = readLifeRestaurantInvitation(market, input, null);
  assert.equal(view.state, "offered");
  return view.offer;
}
function accepted() {
  const input = met();
  const result = advanceLifeRestaurantInvitation(
    market,
    input,
    null,
    { type: "accept", offer: offered(input) },
    true,
  );
  assert.ok(result);
  return result;
}

test("only actual I08 attendance admits a future dinner offer; scoped preview is mandatory", () => {
  for (const input of [
    undefined,
    context(),
    { ...context(), record: scheduled() },
    met(2, 734),
    met(1, 800),
    { ...met(), memory: undefined },
    { ...met(), scope: { ...market, preview: false } },
  ])
    assert.equal(
      readLifeRestaurantInvitation(market, input, null).state,
      "unavailable",
    );
  for (const scope of [
    { ...market, world: "hutong" },
    { ...market, destination: "uk" },
    { ...market, role: "office" },
    { ...market, mode: "travel" },
    { ...market, preview: false },
    restaurant,
  ])
    assert.equal(
      readLifeRestaurantInvitation(scope, met(), null).state,
      "unavailable",
    );
  assert.equal(offered().day, 2);
});

test("pick tonight only while still in the future, otherwise tomorrow; preserve exact I08 provenance", () => {
  const boundary = restaurantInvitation.startsAt;
  assert.equal(offered(met(2, boundary - 1)).day, 2);
  assert.equal(offered(met(2, boundary)).day, 3);
  assert.equal(offered(met(2, boundary + 1)).day, 3);
  assert.deepEqual(offered().source, {
    sourceDay: 1,
    day: 2,
    slot: 735,
    rescheduled: false,
  });
  const extreme = { ...met(), clock: createLifeClock(Number.MAX_SAFE_INTEGER) };
  assert.equal(
    readLifeRestaurantInvitation(market, extreme, null).state,
    "unavailable",
  );
});

test("market proximity, explicit acceptance, exact quote and current offer are required", () => {
  const input = met();
  const before = JSON.stringify(input);
  const offer = offered(input);
  const command = { type: "accept", offer };
  assert.equal(
    advanceLifeRestaurantInvitation(market, input, null, command, false),
    undefined,
  );
  assert.equal(
    advanceLifeRestaurantInvitation(restaurant, input, null, command, true),
    undefined,
  );
  assert.equal(
    advanceLifeRestaurantInvitation(
      market,
      met(2, restaurantInvitation.startsAt),
      null,
      command,
      true,
    ),
    undefined,
  );
  for (const tampered of [
    { ...offer, source: { ...offer.source, slot: 765 } },
    { ...offer, day: 12 },
    { ...offer, minuteOfDay: 740 },
    { ...offer, forced: true },
  ])
    assert.equal(
      advanceLifeRestaurantInvitation(
        market,
        input,
        null,
        { type: "accept", offer: tampered },
        true,
      ),
      undefined,
    );
  const saved = accepted();
  assert.equal(saved.stage, "planned");
  assert.equal(
    advanceLifeRestaurantInvitation(market, input, saved, command, true),
    undefined,
  );
  assert.equal(JSON.stringify(input), before);
});

test("persist one declined or cancelled decision without activating an arrival", () => {
  const input = met();
  const offer = offered(input);
  const declined = advanceLifeRestaurantInvitation(
    market,
    input,
    null,
    { type: "decline", offer },
    true,
  );
  assert.equal(declined?.stage, "declined");
  assert.equal(
    readLifeRestaurantInvitation(restaurant, met(2, 1110), declined).state,
    "declined",
  );
  assert.equal(
    advanceLifeRestaurantInvitation(
      market,
      input,
      declined,
      { type: "accept", offer },
      true,
    ),
    undefined,
  );
  const cancelled = advanceLifeRestaurantInvitation(
    market,
    input,
    accepted(),
    { type: "cancel", offer },
    true,
  );
  assert.equal(cancelled?.stage, "cancelled");
  assert.equal(
    readLifeRestaurantInvitation(restaurant, met(2, 1110), cancelled).state,
    "cancelled",
  );
});

test("arrival needs the restaurant window and leaves no completion when the window ends", () => {
  const saved = accepted();
  for (const [minute, state] of [
    [1109, "planned"],
    [1110, "arrival"],
    [1154, "arrival"],
    [1155, "expired"],
  ] as const)
    assert.equal(
      readLifeRestaurantInvitation(restaurant, met(2, minute), saved).state,
      state,
    );
  assert.equal(
    readLifeRestaurantInvitation(market, met(2, 1110), saved).state,
    "planned",
  );
  assert.equal(
    readLifeRestaurantInvitation(restaurant, met(3, 1110), saved).state,
    "expired",
  );
  assert.deepEqual(
    decodeLifeRestaurantInvitation(JSON.parse(JSON.stringify(saved))),
    saved,
  );
});

test("reject malformed or future decisions, forged completion, and a replaced I08 occurrence", () => {
  const saved = accepted();
  for (const invalid of [
    { ...saved, version: 2 },
    { ...saved, stage: "completed" },
    { ...saved, decidedAt: 0 },
    { ...saved, day: 3 },
    { ...saved, minuteOfDay: 1111 },
  ])
    assert.equal(decodeLifeRestaurantInvitation(invalid), undefined);
  const input = met(2, 1120);
  const replaced = {
    ...input,
    record: {
      version: 1,
      sourceDay: 1,
      day: 2,
      slot: 765,
      rescheduled: true,
      stage: "met",
    },
  } as const;
  assert.equal(
    readLifeRestaurantInvitation(restaurant, replaced, saved).state,
    "unavailable",
  );
  assert.equal(
    readLifeRestaurantInvitation(market, met(2, 735), saved).state,
    "unavailable",
  );
});

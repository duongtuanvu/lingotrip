import assert from "node:assert/strict";
import test from "node:test";
import { readLifePhoneCalendar } from "../apps/web/src/life-phone-calendar.ts";
import { marketAppointmentKey } from "../apps/web/src/life-market-appointment-storage.ts";
import {
  restaurantInvitationKey,
  readRestaurantInvitation,
} from "../apps/web/src/life-restaurant-invitation-storage.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  advanceMarketAppointment,
  marketAppointment,
  type MarketAppointmentInput,
} from "../packages/core/life-market-appointment.ts";
import {
  advanceLifeRestaurantInvitation,
  restaurantInvitation,
} from "../packages/core/life-restaurant-invitation.ts";
import { loadMarketAppointment } from "../apps/web/src/life-market-appointment-storage.ts";

const scope = {
  mode: "life",
  destination: "china",
  world: "market",
  role: "logistics",
  preview: true,
} as const;
const clockKey = "lingotrip:life:clock:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
function savedClock(minuteOfDay: number) {
  return JSON.stringify({
    version: 1,
    destination: "china",
    clock: createLifeClock(1440 + minuteOfDay),
  });
}
function confirmedI08() {
  const before: MarketAppointmentInput = {
    scope,
    clock: createLifeClock(1440 + 700),
    memory: {
      id: "market-first-paid-handoff",
      npc: "sun",
      firstWorkDay: 1,
      relationship: "work-acquaintance",
    },
    record: null,
  };
  const scheduled = advanceMarketAppointment(before, {
    type: "accept",
    day: 2,
    slot: 735,
  });
  assert.ok(scheduled);
  const met = advanceMarketAppointment(
    {
      ...before,
      clock: createLifeClock(1440 + 735),
      record: scheduled,
      player: marketAppointment.player,
      actor: {
        id: "sun",
        world: "market",
        at: marketAppointment.actor,
        settled: true,
      },
    },
    { type: "meet", day: 2, expectedSlot: 735 },
  );
  assert.ok(met?.stage === "met");
  return { scheduled, met };
}

function fixture() {
  const id = "life-wage-logistics-day-1";
  const { met } = confirmedI08();
  const records = new Map([
    [clockKey, savedClock(740)],
    [
      walletKey,
      JSON.stringify({
        version: 1,
        destination: "china",
        inventory: {
          version: 1,
          journey: "beijing",
          openingFen: 0,
          fen: 600,
          applied: [id],
          wallet: [{ id, deltaFen: 600, afterFen: 600 }],
          lines: [],
        },
      }),
    ],
    [marketAppointmentKey, JSON.stringify(met)],
  ]);
  const storage = {
    getItem: (key: string) => records.get(key) ?? null,
    setItem() {
      assert.fail("a calendar read attempted to write");
    },
  };
  function decide(type: "accept" | "decline") {
    const offered = readRestaurantInvitation(scope, storage);
    assert.equal(offered.state, "offered");
    const record = advanceLifeRestaurantInvitation(
      scope,
      loadMarketAppointment(scope, storage),
      null,
      { type, offer: offered.offer },
      true,
    );
    assert.ok(record);
    records.set(restaurantInvitationKey, JSON.stringify(record));
    return record;
  }
  return { storage, records, decide };
}

test("calendar scopes out travel, London, disabled preview, foreign world and invalid roles", () => {
  const { storage } = fixture();
  for (const input of [
    undefined,
    { ...scope, mode: "travel" },
    { ...scope, destination: "uk" },
    { ...scope, preview: "true" },
    { ...scope, world: "london-cafe" },
    { ...scope, role: "constructor" },
  ]) {
    assert.deepEqual(readLifePhoneCalendar(input, storage), {
      state: "unavailable",
    });
  }
});

test("calendar uses real work/study schedule and doesn't manufacture a dinner from an offer", () => {
  const { storage, records } = fixture();
  records.set(clockKey, savedClock(9 * 60 + 20));
  const before = [...records];
  const view = readLifePhoneCalendar({ ...scope, role: "student" }, storage);
  assert.ok(view.state === "ready");
  assert.equal(view.day, 2);
  assert.equal(view.schedule.dayStatus, "active");
  assert.equal(view.schedule.today?.kind, "study");
  assert.equal(view.schedule.today?.startMinuteOfDay, 9 * 60);
  assert.equal(view.schedule.next.day, 3);
  assert.equal(view.dinner, undefined);
  assert.deepEqual([...records], before);

  records.set(clockKey, savedClock(740));
  assert.equal(readRestaurantInvitation(scope, storage).state, "offered");
  const logistics = readLifePhoneCalendar(scope, storage);
  assert.ok(logistics.state === "ready");
  assert.equal(logistics.dinner, undefined);
});

test("calendar shows a real accepted dinner before, during, and after its canonical window", () => {
  const { storage, records, decide } = fixture();
  decide("accept");
  const phone = { ...scope, world: "beihai" };
  for (const [minute, state] of [
    [1109, "planned"],
    [1110, "arrival"],
    [1154, "arrival"],
    [1155, "expired"],
  ] as const) {
    records.set(clockKey, savedClock(minute));
    const before = [...records];
    const view = readLifePhoneCalendar(phone, storage);
    assert.ok(view.state === "ready");
    assert.deepEqual(view.dinner, {
      state,
      day: 2,
      startMinuteOfDay: restaurantInvitation.startsAt,
      endMinuteOfDay: restaurantInvitation.endsAt,
    });
    assert.deepEqual([...records], before);
  }
});

test("declined, corrupt, and unproven dinners never appear in the calendar", () => {
  const { storage, records, decide } = fixture();
  decide("decline");
  for (const tamper of [
    () => {},
    () => records.set(restaurantInvitationKey, "{"),
    () => records.delete(marketAppointmentKey),
  ]) {
    tamper();
    const view = readLifePhoneCalendar(scope, storage);
    assert.ok(view.state === "ready");
    assert.equal(view.dinner, undefined);
  }
});

test("calendar rejects invalid, missing, locked, and concurrently changed clock data", () => {
  const { storage, records, decide } = fixture();
  decide("accept");
  let reads = 0;
  assert.deepEqual(
    readLifePhoneCalendar(scope, {
      getItem(key) {
        if (key === clockKey && ++reads >= 3) return savedClock(741);
        return storage.getItem(key);
      },
    }),
    { state: "unavailable" },
  );
  records.set(clockKey, "broken");
  assert.deepEqual(readLifePhoneCalendar(scope, storage), {
    state: "unavailable",
  });
  records.delete(clockKey);
  assert.deepEqual(readLifePhoneCalendar(scope, storage), {
    state: "unavailable",
  });
  assert.deepEqual(
    readLifePhoneCalendar(scope, {
      getItem() {
        throw new Error("denied");
      },
    }),
    { state: "unavailable" },
  );
});

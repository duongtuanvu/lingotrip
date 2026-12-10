import assert from "node:assert/strict";
import test from "node:test";
import { readLifeCareerJournal } from "../apps/web/src/life-career-journal.ts";
import { hotelCheckoutWorkKey } from "../apps/web/src/life-hotel-checkout-work.ts";
import { lateCheckoutKey } from "../apps/web/src/life-hotel-late-checkout.ts";
import { logisticsCareerKey } from "../apps/web/src/life-logistics-career.ts";
import { exceptionKey } from "../apps/web/src/life-logistics-exception.ts";
import { restaurantWorkKey } from "../apps/web/src/life-restaurant-work-storage.ts";
import { retailSubstituteKey } from "../apps/web/src/life-retail-storage.ts";
import { studentOrientationKey } from "../apps/web/src/life-student-orientation-storage.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import {
  createLifeClock,
  LIFE_MINUTES_PER_DAY,
} from "../packages/core/life-clock.ts";
import {
  advanceRestaurantWork,
  restaurantAmendmentOrders,
  type RestaurantWorkAction,
  type RestaurantWorkShift,
} from "../packages/core/life-restaurant-work.ts";
import {
  postLifeWalletEntry,
  type LifeWalletEntry,
} from "../packages/core/life-wallet.ts";

const restaurant = {
  destination: "china",
  role: "restaurant",
  world: "restaurant",
} as const;
const china = { destination: "china" } as const;
const clockKey = "lingotrip:life:clock:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const gameTime = (day: number, hour: number) =>
  createLifeClock((day - 1) * LIFE_MINUTES_PER_DAY + hour * 60);

function fixture() {
  const data = new Map<string, string>([[travelKey, "preserved Travel data"]]);
  const reads: string[] = [];
  const storage = {
    getItem(key: string) {
      reads.push(key);
      return data.get(key) ?? null;
    },
    setItem() {
      throw new Error("A journal must never write");
    },
  };
  function put(key: string, value: unknown) {
    data.set(key, JSON.stringify(value));
  }
  function time(day: number, hour: number) {
    put(clockKey, { version: 1, ...china, clock: gameTime(day, hour) });
  }
  function earn(entry: LifeWalletEntry) {
    const empty: InventoryState = {
      version: 1,
      journey: "beijing",
      openingFen: 0,
      fen: 0,
      wallet: [],
      lines: [],
      applied: [],
    };
    const result = postLifeWalletEntry("china", empty, entry);
    assert(result.ok);
    put(walletKey, { version: 1, ...china, inventory: result.state });
  }
  return { data, reads, storage, put, time, earn };
}

test("an earned restaurant amendment is shown outside the shift; the read model writes nothing", () => {
  const f = fixture();
  const order = restaurantAmendmentOrders.revised;
  let record: RestaurantWorkShift = {
    version: 1,
    day: 1,
    stage: "handed-over",
  };
  const actions: RestaurantWorkAction[] = [
    { type: "receive-amendment", at: "gao" },
    { type: "count", at: "protein-table", serving: order },
    { type: "confirm", at: "protein-table", preference: order.preference },
    { type: "handoff", at: "pickup-tray" },
  ];
  for (const action of actions) {
    const result = advanceRestaurantWork(
      restaurant,
      gameTime(2, 9),
      2,
      record,
      action,
    );
    assert.equal(result.state, "saved");
    if (result.state !== "saved") throw Error("Expected saved step");
    record = result.value;
  }
  f.time(2, 19);
  f.put(restaurantWorkKey, record);
  const snapshot = new Map(f.data);
  const journal = readLifeCareerJournal(restaurant, f.storage);
  assert.equal(journal.state, "completed");
  assert.equal(journal.state === "completed" && journal.day, 2);
  assert.deepEqual(f.data, snapshot);
  assert.deepEqual(f.reads, [clockKey, restaurantWorkKey]);
});

test("opening with a different role or unsupported destination does not reuse history", () => {
  const f = fixture();
  f.put(restaurantWorkKey, {
    version: 1,
    day: 1,
    stage: "amendment-handed-over",
  });
  assert.equal(
    readLifeCareerJournal({ ...china, role: "retail" }, f.storage).state,
    "not-started",
  );
  assert.ok(!f.reads.includes(restaurantWorkKey));
  f.reads.length = 0;
  assert.deepEqual(
    readLifeCareerJournal({ ...restaurant, destination: "uk" }, f.storage),
    { state: "hidden" },
  );
  assert.deepEqual(f.reads, []);
});

test("retail replacement carries forward its verified state without reopening or creating an achievement", () => {
  const f = fixture();
  const scope = { ...china, role: "retail" } as const;
  const ticket = { version: 1, startedDay: 2, qualifiedDay: 1 } as const;
  f.time(6, 20);
  f.put(retailSubstituteKey, { ...ticket, stage: "packed" });
  const partial = readLifeCareerJournal(scope, f.storage);
  assert.equal(partial.state, "in-progress");
  assert.match(
    partial.state === "in-progress" ? (partial.next ?? "") : "",
    /xem lịch/,
  );
  f.put(retailSubstituteKey, { ...ticket, stage: "handed-over" });
  assert.equal(readLifeCareerJournal(scope, f.storage).state, "completed");
  f.put(retailSubstituteKey, null);
  assert.equal(readLifeCareerJournal(scope, f.storage).state, "unavailable");
});

test("hotel and logistics use the same persisted prerequisites as the work panels", () => {
  const hotel = fixture();
  const desk = { ...china, role: "hospitality" } as const;
  hotel.time(4, 21);
  hotel.earn({
    kind: "wage",
    shiftId: "hotel-wang-training-d3-s840",
    amountFen: 800,
  });
  hotel.put(hotelCheckoutWorkKey, {
    version: 1,
    trainingDay: 3,
    stage: "completed",
  });
  hotel.put(lateCheckoutKey, {
    version: 1,
    trainingDay: 3,
    stage: "completed",
  });
  assert.equal(readLifeCareerJournal(desk, hotel.storage).state, "completed");
  hotel.time(2, 8);
  assert.equal(readLifeCareerJournal(desk, hotel.storage).state, "unavailable");

  const handling = fixture();
  const market = { ...china, role: "logistics" } as const;
  handling.time(6, 22);
  handling.earn({ kind: "wage", shiftId: "logistics-day-1", amountFen: 600 });
  handling.put(logisticsCareerKey, {
    version: 1,
    receipt: "life-wage-logistics-day-1",
    state: "appointed",
  });
  handling.put(exceptionKey, { version: 1, stage: "approved" });
  assert.equal(
    readLifeCareerJournal(market, handling.storage).state,
    "completed",
  );
  handling.put(logisticsCareerKey, { version: 2, state: "appointed" });
  assert.equal(
    readLifeCareerJournal(market, handling.storage).state,
    "unavailable",
  );
});

test("future, corrupt or inaccessible records are unavailable and never rewritten", () => {
  const f = fixture();
  f.time(2, 9);
  for (const raw of [
    "{",
    '{"version":2}',
    '{"version":1,"day":4,"stage":"amendment-handed-over"}',
  ]) {
    f.data.set(restaurantWorkKey, raw);
    assert.equal(
      readLifeCareerJournal(restaurant, f.storage).state,
      "unavailable",
    );
    assert.equal(f.data.get(restaurantWorkKey), raw);
  }
  f.data.set(clockKey, "no clock");
  assert.equal(
    readLifeCareerJournal(restaurant, f.storage).state,
    "unavailable",
  );
  assert.equal(
    readLifeCareerJournal(restaurant, {
      getItem() {
        throw Error("Denied");
      },
    }).state,
    "unavailable",
  );
  assert.equal(f.data.get(travelKey), "preserved Travel data");
});

test("Beijing student orientation stays complete outside its hours and London remains hidden", () => {
  const f = fixture();
  const scope = { ...china, role: "student" } as const;
  f.time(6, 21);
  f.put(studentOrientationKey, { version: 1, stage: "completed" });
  assert.equal(readLifeCareerJournal(scope, f.storage).state, "completed");
  f.put(studentOrientationKey, { version: 0, stage: "completed" });
  assert.equal(readLifeCareerJournal(scope, f.storage).state, "unavailable");
  assert.deepEqual(
    readLifeCareerJournal({ ...scope, destination: "uk" }, f.storage),
    { state: "hidden" },
  );
});

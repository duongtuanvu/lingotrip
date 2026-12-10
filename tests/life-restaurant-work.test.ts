import assert from "node:assert/strict";
import { test } from "node:test";
import {
  inspectRestaurantWork,
  restaurantWorkKey,
  writeRestaurantWork,
} from "../apps/web/src/life-restaurant-work-storage.ts";
import {
  lifeRolesFor,
  readLifeCharacter,
} from "../packages/core/life-character.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  advanceRestaurantWork,
  decodeRestaurantWorkShift,
  restaurantOrderFor,
} from "../packages/core/life-restaurant-work.ts";
import { resolveLifeStart } from "../packages/core/life-start-scenario.ts";

const scope = { destination: "china", world: "restaurant", role: "restaurant" };
const day1 = createLifeClock(8 * 60);
const day2 = createLifeClock(24 * 60 + 8 * 60);
const receive = { type: "receive", at: "gao" } as const;
const count = {
  type: "count",
  at: "protein-table",
  serving: { dish: "tomato-egg", bowls: 2 },
} as const;
const confirm = {
  type: "confirm",
  at: "protein-table",
  preference: "no-scallion",
} as const;
const handoff = { type: "handoff", at: "pickup-tray" } as const;
const clockKey = "lingotrip:life:clock:v1:china";

test("restaurant role is Beijing-only and retains the old start for other roles", () => {
  const profile = {
    name: "An",
    look: "traveler-male",
    destination: "china",
    role: "restaurant",
    beginning: "settling",
    goal: "career",
  };
  assert.equal(readLifeCharacter(profile)?.role, "restaurant");
  assert.equal(readLifeCharacter({ ...profile, destination: "uk" }), undefined);
  assert.equal(Object.hasOwn(lifeRolesFor("uk"), "restaurant"), false);
  assert.equal(
    resolveLifeStart("china", "settling", "restaurant").world,
    "restaurant",
  );
  assert.equal(
    resolveLifeStart("china", "arrival", "restaurant").world,
    "pek-arrivals",
  );
  assert.equal(
    resolveLifeStart("china", "settling", "hospitality").world,
    "hotel",
  );
  assert.equal(
    resolveLifeStart("china", "settling", "retail").world,
    "convenience",
  );
});

test("handoff requires correct dish, count, and dietary preference in the correct place and shift", () => {
  assert.equal(
    advanceRestaurantWork(scope, day2, 1, null, receive).state,
    "closed",
  );
  assert.equal(
    advanceRestaurantWork({ ...scope, role: "hotel" }, day1, 1, null, receive)
      .state,
    "closed",
  );
  assert.equal(
    advanceRestaurantWork(scope, createLifeClock(12 * 60), 1, null, receive)
      .state,
    "closed",
  );
  assert.equal(
    advanceRestaurantWork(scope, day1, 1, null, handoff).state,
    "stale",
  );
  const begun = advanceRestaurantWork(scope, day1, 1, null, receive);
  assert(begun.state === "saved");
  assert.equal(
    advanceRestaurantWork(scope, day1, 1, begun.value, confirm).state,
    "stale",
  );
  assert.equal(
    advanceRestaurantWork(scope, day1, 1, begun.value, {
      ...count,
      serving: { dish: "beef", bowls: 2 },
    }).state,
    "wrong-dish",
  );
  assert.equal(
    advanceRestaurantWork(scope, day1, 1, begun.value, {
      ...count,
      serving: { dish: "tomato-egg", bowls: 1 },
    }).state,
    "wrong-count",
  );
  const counted = advanceRestaurantWork(scope, day1, 1, begun.value, count);
  assert(counted.state === "saved");
  assert.equal(
    advanceRestaurantWork(scope, day1, 1, counted.value, {
      ...confirm,
      preference: "less-chili",
    }).state,
    "wrong-preference",
  );
  const prepared = advanceRestaurantWork(
    scope,
    day1,
    1,
    counted.value,
    confirm,
  );
  assert(prepared.state === "saved");
  assert.equal(
    advanceRestaurantWork(scope, day1, 1, prepared.value, {
      ...handoff,
      at: "gao",
    }).state,
    "stale",
  );
  const closed = advanceRestaurantWork(scope, day1, 1, prepared.value, handoff);
  assert(closed.state === "saved");
  assert.equal(closed.value.stage, "handed-over");
  assert.equal(
    advanceRestaurantWork(scope, day1, 1, closed.value, handoff).state,
    "stale",
  );
  assert.equal(
    advanceRestaurantWork(scope, day2, 2, closed.value, receive).state,
    "saved",
  );
  assert.deepEqual(restaurantOrderFor(2), {
    dish: "beef",
    bowls: 1,
    preference: "less-chili",
  });
  assert.equal(
    decodeRestaurantWorkShift({ ...closed.value, day: 7 }),
    undefined,
  );
});

test("retail, Life Wallet and Travel remain intact; bad restaurant records fail closed", async () => {
  const wallet = "lingotrip:life:wallet:v1:china",
    travel = "lingotrip:rpg:inventory:beijing:v1",
    retail = "lingotrip:life:career:retail:v1:china";
  const storage = new Map([
    [wallet, "wallet"],
    [travel, "travel"],
    [retail, "retail"],
  ]);
  const io = {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => void storage.set(k, v),
  };
  const locks = {
    request: async (_: string, fn: () => unknown) => fn(),
  } as Pick<LockManager, "request">;
  assert.equal(
    (await writeRestaurantWork(scope, 1, receive, io, undefined)).state,
    "unavailable",
  );
  for (const action of [receive, count, confirm, handoff])
    assert.equal(
      (await writeRestaurantWork(scope, 1, action, io, locks)).state,
      "saved",
    );
  assert.deepEqual(inspectRestaurantWork(scope, io), {
    state: "open",
    day: 1,
    stage: "handed-over",
  });
  assert.equal(storage.get(wallet), "wallet");
  assert.equal(storage.get(travel), "travel");
  assert.equal(storage.get(retail), "retail");
  storage.set(
    clockKey,
    JSON.stringify({ version: 1, destination: "china", clock: day2 }),
  );
  assert.deepEqual(inspectRestaurantWork(scope, io), {
    state: "open",
    day: 2,
    stage: undefined,
    canAmend: true,
  });
  storage.set(restaurantWorkKey, "bad");
  assert.equal(
    (await writeRestaurantWork(scope, 2, receive, io, locks)).state,
    "unavailable",
  );
  assert.equal(storage.get(restaurantWorkKey), "bad");
});

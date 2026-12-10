import assert from "node:assert/strict";
import { test } from "node:test";
import {
  inspectRestaurantWork,
  restaurantWorkKey,
  writeRestaurantWork,
} from "../apps/web/src/life-restaurant-work-storage.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  advanceRestaurantWork,
  restaurantAmendmentOrders,
  type RestaurantWorkAction,
} from "../packages/core/life-restaurant-work.ts";

const scope = { destination: "china", world: "restaurant", role: "restaurant" };
const day2 = createLifeClock(1440 + 8 * 60);
const day3 = createLifeClock(2880 + 8 * 60);
const received = { type: "receive-amendment", at: "gao" } as const;
const count = {
  type: "count",
  at: "protein-table",
  serving: { dish: "beef", bowls: 2 },
} as const;
const confirm = {
  type: "confirm",
  at: "protein-table",
  preference: "no-scallion",
} as const;
const handoff = { type: "handoff", at: "pickup-tray" } as const;
const previous = { version: 1, day: 1, stage: "handed-over" } as const;

test("H10 requires a completed ordinary shift on a prior day, manager, active clock and Beijing restaurant role", () => {
  assert.equal(
    advanceRestaurantWork(scope, day2, 2, previous, received).state,
    "saved",
  );
  assert.equal(
    advanceRestaurantWork(scope, day2, 2, null, received).state,
    "stale",
  );
  assert.equal(
    advanceRestaurantWork(
      scope,
      day2,
      2,
      { ...previous, stage: "confirmed" },
      received,
    ).state,
    "stale",
  );
  assert.equal(
    advanceRestaurantWork(scope, day2, 2, { ...previous, day: 2 }, received)
      .state,
    "stale",
  );
  assert.equal(
    advanceRestaurantWork(scope, day2, 2, { ...previous, day: 3 }, received)
      .state,
    "unavailable",
  );
  assert.equal(
    advanceRestaurantWork(
      scope,
      day2,
      2,
      { ...previous, stage: "amendment-handed-over" },
      received,
    ).state,
    "stale",
  );
  assert.equal(
    advanceRestaurantWork(scope, day2, 2, previous, {
      ...received,
      at: "protein-table",
    }).state,
    "stale",
  );
  assert.equal(
    advanceRestaurantWork(scope, day2, 1, previous, received).state,
    "closed",
  );
  assert.equal(
    advanceRestaurantWork(
      scope,
      createLifeClock(1440 + 12 * 60),
      2,
      previous,
      received,
    ).state,
    "closed",
  );
  for (const invalid of [
    { ...scope, role: "retail" },
    { ...scope, world: "hotel" },
    { ...scope, destination: "uk" },
  ])
    assert.equal(
      advanceRestaurantWork(invalid, day2, 2, previous, received).state,
      "closed",
    );
  assert.deepEqual(
    advanceRestaurantWork(scope, day2, 2, previous, {
      type: "receive",
      at: "gao",
    }),
    {
      state: "saved",
      value: { version: 1, day: 2, stage: "received" },
    },
  );
});

test("H10 honors only the revised ticket and advances exactly one step at the matching work station", () => {
  assert.deepEqual(restaurantAmendmentOrders, {
    original: { dish: "tomato-egg", bowls: 1, preference: "less-chili" },
    revised: { dish: "beef", bowls: 2, preference: "no-scallion" },
  });
  const started = advanceRestaurantWork(scope, day2, 2, previous, received);
  assert(started.state === "saved");
  assert.equal(started.value.stage, "amendment-received");
  assert.equal(
    advanceRestaurantWork(scope, day2, 2, started.value, {
      ...count,
      serving: restaurantAmendmentOrders.original,
    }).state,
    "wrong-dish",
  );
  assert.equal(
    advanceRestaurantWork(scope, day2, 2, started.value, {
      ...count,
      serving: { dish: "beef", bowls: 1 },
    }).state,
    "wrong-count",
  );
  assert.equal(
    advanceRestaurantWork(scope, day2, 2, started.value, {
      ...count,
      at: "pickup-tray",
    }).state,
    "stale",
  );
  assert.equal(
    advanceRestaurantWork(scope, day2, 2, started.value, confirm).state,
    "stale",
  );
  const counted = advanceRestaurantWork(scope, day2, 2, started.value, count);
  assert(counted.state === "saved");
  assert.equal(counted.value.stage, "amendment-counted");
  assert.equal(
    advanceRestaurantWork(scope, day2, 2, counted.value, {
      ...confirm,
      preference: restaurantAmendmentOrders.original.preference,
    }).state,
    "wrong-preference",
  );
  assert.equal(
    advanceRestaurantWork(scope, day2, 2, counted.value, {
      ...confirm,
      at: "gao",
    }).state,
    "stale",
  );
  assert.equal(
    advanceRestaurantWork(scope, day2, 2, counted.value, handoff).state,
    "stale",
  );
  const confirmed = advanceRestaurantWork(
    scope,
    day2,
    2,
    counted.value,
    confirm,
  );
  assert(confirmed.state === "saved");
  assert.equal(confirmed.value.stage, "amendment-confirmed");
  assert.equal(
    advanceRestaurantWork(scope, day2, 2, confirmed.value, {
      ...handoff,
      at: "protein-table",
    }).state,
    "stale",
  );
  assert.equal(
    advanceRestaurantWork(scope, day3, 3, confirmed.value, handoff).state,
    "stale",
  );
  const settled = advanceRestaurantWork(
    scope,
    day2,
    2,
    confirmed.value,
    handoff,
  );
  assert(settled.state === "saved");
  assert.equal(settled.value.stage, "amendment-handed-over");
  assert.equal(
    advanceRestaurantWork(scope, day2, 2, settled.value, handoff).state,
    "stale",
  );
  assert.equal(
    advanceRestaurantWork(scope, day2, 2, settled.value, received).state,
    "stale",
  );
});

test("H10 reloads every saved amendment stage, concurrent handoffs settle once, unrelated saves remain untouched", async () => {
  const clockKey = "lingotrip:life:clock:v1:china";
  const unrelated = [
    ["lingotrip:life:wallet:v1:china", "wallet"],
    ["lingotrip:rpg:inventory:beijing:v1", "travel"],
    ["lingotrip:life:career:retail:v1:china", "retail"],
  ] as const;
  const data = new Map<string, string>([
    ...unrelated,
    [restaurantWorkKey, JSON.stringify(previous)],
    [
      clockKey,
      JSON.stringify({ version: 1, destination: "china", clock: day2 }),
    ],
  ]);
  const writes: string[] = [];
  const attach = () => ({
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      writes.push(key);
      data.set(key, value);
    },
  });
  const queues = new Map<string, Promise<unknown>>();
  const locks = {
    request(name: string, fn: () => unknown) {
      const job = (queues.get(name) ?? Promise.resolve()).then(fn);
      queues.set(
        name,
        job.catch(() => undefined),
      );
      return job;
    },
  } as Pick<LockManager, "request">;
  assert.equal(
    (await writeRestaurantWork(scope, 2, received, attach(), undefined)).state,
    "unavailable",
  );
  for (const [action, stage] of [
    [received, "amendment-received"],
    [count, "amendment-counted"],
    [confirm, "amendment-confirmed"],
  ] as const satisfies readonly [RestaurantWorkAction, string][]) {
    assert.equal(
      (await writeRestaurantWork(scope, 2, action, attach(), locks)).state,
      "saved",
    );
    assert.deepEqual(inspectRestaurantWork(scope, attach()), {
      state: "open",
      day: 2,
      stage,
    });
  }
  const attempts = await Promise.all([
    writeRestaurantWork(scope, 2, handoff, attach(), locks),
    writeRestaurantWork(scope, 2, handoff, attach(), locks),
  ]);
  assert.deepEqual(attempts.map((r) => r.state).sort(), ["saved", "stale"]);
  assert.deepEqual(inspectRestaurantWork(scope, attach()), {
    state: "open",
    day: 2,
    stage: "amendment-handed-over",
  });
  assert.deepEqual(writes, [
    restaurantWorkKey,
    restaurantWorkKey,
    restaurantWorkKey,
    restaurantWorkKey,
  ]);
  for (const [key, value] of unrelated) assert.equal(data.get(key), value);
  data.set(restaurantWorkKey, "broken");
  assert.equal(
    (await writeRestaurantWork(scope, 2, received, attach(), locks)).state,
    "unavailable",
  );
  assert.equal(data.get(restaurantWorkKey), "broken");
});

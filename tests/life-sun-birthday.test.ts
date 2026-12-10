import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  lifeSunBirthday,
  lifeSunBirthdayKey,
  readLifeSunBirthday,
  writeLifeSunBirthday,
  type LifeSunBirthdayAction,
  type LifeSunBirthdayPresence,
  type LifeSunBirthdayScope,
} from "../apps/web/src/life-sun-birthday.ts";
import { marketAcquaintanceKey } from "../apps/web/src/life-market-acquaintance.ts";

const scope = {
  mode: "life",
  destination: "china",
  role: "logistics",
  world: "market",
  preview: true,
} as const;
const walletKey = "lingotrip:life:wallet:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const tradeKey = "fixture:unchanged-travel";
const receipt = "life-wage-logistics-day-1";
const epoch = 7;
function locks(onRequest?: (key: string) => void) {
  const active = new Map<string, Promise<unknown>>();
  return {
    request<T>(key: string, callback: () => T | Promise<T>): Promise<T> {
      onRequest?.(key);
      const previous = active.get(key);
      const result = Promise.resolve(previous)
        .catch(() => undefined)
        .then(callback);
      active.set(key, result);
      return result;
    },
  } as Pick<LockManager, "request">;
}
function seeded() {
  const events: string[] = [];
  const data = new Map<string, string>();
  const store = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      events.push(key);
      data.set(key, value);
    },
  };
  const at = (day: number) =>
    data.set(
      clockKey,
      JSON.stringify({
        version: 1,
        destination: "china",
        clock: createLifeClock((day - 1) * 1440 + 540),
      }),
    );
  at(2);
  data.set(
    walletKey,
    JSON.stringify({
      version: 1,
      destination: "china",
      inventory: {
        version: 1,
        journey: "beijing",
        openingFen: 0,
        fen: 600,
        lines: [],
        applied: [receipt],
        wallet: [{ id: receipt, deltaFen: 600, afterFen: 600 }],
      },
    }),
  );
  data.set(tradeKey, "old data");
  return { events, data, store, at };
}
const sun = {
  ...scope,
  active: true,
  layered: true,
  navigating: false,
  sceneEpoch: epoch,
  approach: { x: 6.5, y: 6.75 },
  player: { x: 6.5, y: 6.75 },
  target: {
    id: lifeSunBirthday.npc,
    x: 6.5,
    y: 5.8,
    visible: true,
    settled: true,
  },
} as const;
const card = {
  ...sun,
  approach: lifeSunBirthday.cardApproach,
  player: lifeSunBirthday.cardApproach,
  target: {
    id: lifeSunBirthday.card,
    ...lifeSunBirthday.cardAt,
    visible: true,
    settled: true,
  },
} as const;
function action(
  type: LifeSunBirthdayAction["type"],
  state: LifeSunBirthdayAction["expected"]["state"],
  firstWorkDay = 1,
): LifeSunBirthdayAction {
  return { type, expected: { state, firstWorkDay }, sceneEpoch: epoch };
}
test("only a prior-day paid acquaintance can lead to the optional preview", () => {
  const { data, at, store, events } = seeded();
  at(1);
  assert.deepEqual(readLifeSunBirthday(scope, store), { state: "unavailable" });
  at(2);
  assert.deepEqual(readLifeSunBirthday(scope, store), {
    state: "offered",
    firstWorkDay: 1,
  });
  for (const wrong of [
    { world: "hotel" },
    { role: "hospitality" },
    { preview: false },
    { mode: "travel" },
    { destination: "uk" },
  ] as Partial<LifeSunBirthdayScope>[])
    assert.deepEqual(readLifeSunBirthday({ ...scope, ...wrong }, store), {
      state: "unavailable",
    });
  data.set(marketAcquaintanceKey, JSON.stringify({ version: 5 }));
  assert.deepEqual(readLifeSunBirthday(scope, store), { state: "unavailable" });
  data.delete(marketAcquaintanceKey);
  const wallet = JSON.parse(data.get(walletKey)!);
  wallet.inventory.applied = [];
  data.set(walletKey, JSON.stringify(wallet));
  assert.deepEqual(readLifeSunBirthday(scope, store), { state: "unavailable" });
  assert.deepEqual(events, []);
});
test("an accepted friendship flow requires card stand then actual NPC; greeting persists locally", async () => {
  const { data, at, store, events } = seeded();
  const guard = locks();
  const apply = (
    type: LifeSunBirthdayAction["type"],
    state: LifeSunBirthdayAction["expected"]["state"],
    presence: LifeSunBirthdayPresence,
  ) =>
    writeLifeSunBirthday(
      scope,
      action(type, state),
      store,
      guard,
      () => presence,
    );
  const before = new Map(data);
  assert.deepEqual(await apply("choose-card", "offered", card), {
    state: "invalid",
  });
  assert.deepEqual(await apply("accept", "offered", sun), {
    state: "accepted",
    firstWorkDay: 1,
  });
  assert.deepEqual(await apply("deliver", "accepted", sun), {
    state: "invalid",
  });
  assert.deepEqual(await apply("choose-card", "accepted", sun), {
    state: "unavailable",
  });
  assert.deepEqual(await apply("choose-card", "accepted", card), {
    state: "ready",
    firstWorkDay: 1,
  });
  assert.deepEqual(await apply("deliver", "ready", card), {
    state: "unavailable",
  });
  assert.deepEqual(await apply("deliver", "ready", sun), {
    state: "delivered",
    firstWorkDay: 1,
    deliveredDay: 2,
  });
  const after = new Map(data);
  after.delete(lifeSunBirthdayKey);
  assert.deepEqual(after, before);
  assert.deepEqual(events, [
    lifeSunBirthdayKey,
    lifeSunBirthdayKey,
    lifeSunBirthdayKey,
  ]);
  at(3);
  const reloaded = { ...store };
  assert.deepEqual(readLifeSunBirthday(scope, reloaded), {
    state: "delivered",
    firstWorkDay: 1,
    deliveredDay: 2,
  });
  assert.deepEqual(await apply("deliver", "ready", sun), { state: "changed" });
  assert.deepEqual(await apply("deliver", "delivered", sun), {
    state: "invalid",
  });
});
test("decline is terminal without a gift or changes to existing save state", async () => {
  const { data, store, events } = seeded();
  const wallet = data.get(walletKey);
  const time = data.get(clockKey);
  assert.deepEqual(
    await writeLifeSunBirthday(
      scope,
      action("decline", "offered"),
      store,
      locks(),
      () => sun,
    ),
    { state: "declined", firstWorkDay: 1 },
  );
  assert.deepEqual(
    await writeLifeSunBirthday(
      scope,
      action("accept", "offered"),
      store,
      locks(),
      () => sun,
    ),
    { state: "changed" },
  );
  assert.deepEqual(readLifeSunBirthday(scope, store), {
    state: "declined",
    firstWorkDay: 1,
  });
  assert.equal(data.get(walletKey), wallet);
  assert.equal(data.get(clockKey), time);
  assert.deepEqual(events, [lifeSunBirthdayKey]);
});
test("absent, spoofed, wrong-world, moving or stale scene presence cannot commit", async () => {
  const { store, events } = seeded();
  const deliveries: Array<LifeSunBirthdayPresence | undefined> = [
    undefined,
    { ...sun, active: false },
    { ...sun, layered: false },
    { ...sun, world: "hotel" },
    { ...sun, sceneEpoch: epoch + 1 },
    { ...sun, navigating: true },
    { ...sun, player: { x: Number.NaN, y: 6 } },
    { ...sun, approach: { x: 0, y: 0 }, player: { x: 0, y: 0 } },
    { ...sun, target: { ...sun.target, visible: false } },
    { ...sun, target: { ...sun.target, settled: false } },
    card,
  ];
  for (const presence of deliveries)
    assert.deepEqual(
      await writeLifeSunBirthday(
        scope,
        action("accept", "offered"),
        store,
        locks(),
        () => presence,
      ),
      { state: "unavailable" },
    );
  assert.deepEqual(
    await writeLifeSunBirthday(
      scope,
      action("accept", "offered"),
      store,
      undefined,
      () => sun,
    ),
    { state: "unavailable" },
  );
  assert.deepEqual(events, []);
  await writeLifeSunBirthday(
    scope,
    action("accept", "offered"),
    store,
    locks(),
    () => sun,
  );
  assert.deepEqual(
    await writeLifeSunBirthday(
      scope,
      action("choose-card", "accepted"),
      store,
      locks(),
      () => ({
        ...card,
        target: { ...card.target, x: card.target.x + 0.25 },
      }),
    ),
    { state: "unavailable" },
  );
  assert.deepEqual(readLifeSunBirthday(scope, store), {
    state: "accepted",
    firstWorkDay: 1,
  });
  assert.deepEqual(events, [lifeSunBirthdayKey]);
});
test("a declined or accepted decision can win only once across concurrent tabs", async () => {
  const { events, store } = seeded();
  const visited: string[] = [];
  const guard = locks((key) => visited.push(key));
  const results = await Promise.all([
    writeLifeSunBirthday(
      scope,
      action("accept", "offered"),
      store,
      guard,
      () => sun,
    ),
    writeLifeSunBirthday(
      scope,
      action("decline", "offered"),
      store,
      guard,
      () => sun,
    ),
  ]);
  assert.deepEqual(results, [
    { state: "accepted", firstWorkDay: 1 },
    { state: "changed" },
  ]);
  assert.deepEqual(events, [lifeSunBirthdayKey]);
  assert.deepEqual(
    visited.filter((key, i) => visited.indexOf(key) === i),
    [clockKey, walletKey, marketAcquaintanceKey, lifeSunBirthdayKey],
  );
});
test("invalid or mismatched saved history cannot be overwritten by a stale action", async () => {
  const { data, store, events } = seeded();
  for (const bad of [
    "{ broken",
    JSON.stringify({
      version: 1,
      state: "delivered",
      firstWorkDay: 2,
      acceptedDay: 2,
      cardDay: 2,
      deliveredDay: 2,
    }),
    JSON.stringify({
      version: 1,
      state: "delivered",
      firstWorkDay: 1,
      acceptedDay: 2,
      cardDay: 2,
      deliveredDay: 3,
    }),
    JSON.stringify({
      version: 1,
      state: "declined",
      firstWorkDay: 1,
      declinedDay: 2,
      extra: "not a record",
    }),
  ]) {
    data.set(lifeSunBirthdayKey, bad);
    assert.deepEqual(readLifeSunBirthday(scope, store), {
      state: "unavailable",
    });
    assert.deepEqual(
      await writeLifeSunBirthday(
        scope,
        action("accept", "offered"),
        store,
        locks(),
        () => sun,
      ),
      { state: "unavailable" },
    );
    assert.equal(data.get(lifeSunBirthdayKey), bad);
  }
  assert.deepEqual(events, []);
});

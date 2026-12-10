import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  confirmApartmentLease,
  quoteApartmentLease,
} from "../packages/core/life-apartment-lease.ts";
import { lifeHome } from "../packages/core/life-worlds.ts";
import {
  lifeHomeCheckinKey,
  readLifeHomeCheckin,
  writeLifeHomeCheckin,
  type LifeHomeCheckinAction,
  type LifeHomeCheckinPresence,
  type LifeHomeCheckinScope,
} from "../apps/web/src/life-home-checkin.ts";

const scope = {
  mode: "life",
  destination: "china",
  world: lifeHome.world,
  preview: true,
  phonePreview: true,
  clockPreview: true,
} as const;
const clockKey = "lingotrip:life:clock:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const travelKey = "fixture:travel";
const epoch = 3;
const presence = {
  ...scope,
  active: true,
  layered: true,
  navigating: false,
  sceneEpoch: epoch,
  player: { x: 4.5, y: 6.4 },
} as const;
function locks(trace: string[] = []) {
  const active = new Map<string, Promise<unknown>>();
  return {
    request<T>(key: string, callback: () => T | Promise<T>) {
      trace.push(key);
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
  const writes: string[] = [];
  const data = new Map<string, string>();
  const store = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      writes.push(key);
      data.set(key, value);
    },
  };
  const at = (day: number, minutes = 600) => {
    const clock = createLifeClock((day - 1) * 1440 + minutes);
    data.set(
      clockKey,
      JSON.stringify({ version: 1, destination: "china", clock }),
    );
    return clock;
  };
  const profile = {
    version: 1,
    revision: 1,
    character: {
      name: "An",
      destination: "china",
      role: "office",
      goal: "friends",
      beginning: "settling",
      look: "traveler-male",
    },
  };
  data.set(profileKey, JSON.stringify(profile));
  const funds = {
    version: 1,
    journey: "beijing",
    openingFen: 0,
    fen: 6500,
    wallet: [{ id: "life-wage-test-receipt", deltaFen: 6500, afterFen: 6500 }],
    applied: ["life-wage-test-receipt"],
    lines: [],
  };
  const clock = at(1);
  const apartmentScope = {
    destination: "china",
    world: lifeHome.world,
  } as const;
  const quote = quoteApartmentLease(apartmentScope, funds, clock);
  assert.ok(quote);
  const rent = confirmApartmentLease(apartmentScope, funds, clock, quote);
  assert.ok(rent.ok);
  data.set(
    walletKey,
    JSON.stringify({
      version: 1,
      destination: "china",
      inventory: rent.state,
    }),
  );
  data.set(travelKey, "unchanged Travel");
  function expected() {
    const current = readLifeHomeCheckin(scope, store);
    assert.notEqual(current.state, "unavailable");
    if (current.state === "unavailable") throw Error("Unexpected unavailable");
    return current;
  }
  return { writes, data, store, at, profile, expected };
}
test("requires all preview flags, a valid saved profile, and an active real lease", () => {
  const { data, store, at, writes, expected } = seeded();
  assert.equal(expected().state, "offered");
  for (const wrong of [
    { mode: "travel" },
    { destination: "uk" },
    { world: "dongcheng" },
    { preview: false },
    { phonePreview: false },
    { clockPreview: false },
  ] as Partial<LifeHomeCheckinScope>[])
    assert.deepEqual(readLifeHomeCheckin({ ...scope, ...wrong }, store), {
      state: "unavailable",
    });
  at(15, 719);
  assert.equal(expected().state, "offered");
  at(15, 720);
  assert.deepEqual(readLifeHomeCheckin(scope, store), { state: "unavailable" });
  at(1);
  data.delete(profileKey);
  assert.deepEqual(readLifeHomeCheckin(scope, store), { state: "unavailable" });
  assert.deepEqual(writes, []);
});
test("can opt out, revisit, choose a contact and complete only the corresponding authored reply", async () => {
  const { data, store, writes, expected } = seeded();
  const guard = locks();
  const act = (
    event:
      | Omit<
          Extract<LifeHomeCheckinAction, { type: "reply" }>,
          "expected" | "sceneEpoch"
        >
      | Omit<
          Extract<LifeHomeCheckinAction, { type: "choose" }>,
          "expected" | "sceneEpoch"
        >
      | { type: "decline" | "revisit" },
  ) =>
    writeLifeHomeCheckin(
      scope,
      { ...event, expected: expected(), sceneEpoch: epoch },
      store,
      guard,
      () => presence,
    );
  const original = new Map(data);
  assert.equal(
    (await act({ type: "reply", replyId: "settled-in" })).state,
    "invalid",
  );
  assert.equal((await act({ type: "decline" })).state, "declined");
  assert.equal(
    (await act({ type: "choose", contact: "relative" })).state,
    "invalid",
  );
  assert.equal((await act({ type: "revisit" })).state, "offered");
  assert.deepEqual(await act({ type: "choose", contact: "relative" }), {
    state: "chosen",
    contact: "relative",
    topic: "settling",
    revision: 3,
    leaseId: "life-expense-apartment-lease-d1",
    profileRevision: 1,
  });
  assert.equal(
    (await act({ type: "reply", replyId: "practice-now" })).state,
    "invalid",
  );
  const done = await act({ type: "reply", replyId: "settled-in" });
  assert.deepEqual(done, {
    state: "completed",
    contact: "relative",
    topic: "settling",
    replyId: "settled-in",
    revision: 4,
    leaseId: "life-expense-apartment-lease-d1",
    profileRevision: 1,
  });
  assert.deepEqual(readLifeHomeCheckin(scope, { ...store }), done);
  assert.equal(
    (await act({ type: "reply", replyId: "settled-in" })).state,
    "invalid",
  );
  const preserved = new Map(data);
  preserved.delete(lifeHomeCheckinKey);
  assert.deepEqual(preserved, original);
  assert.deepEqual(writes, Array(4).fill(lifeHomeCheckinKey));
});
test("friend route can be set aside after choice, then replayed without rewards", async () => {
  const { store, expected, writes, data } = seeded();
  const guard = locks();
  async function accept() {
    return writeLifeHomeCheckin(
      scope,
      {
        type: "choose",
        contact: "friend",
        expected: expected(),
        sceneEpoch: epoch,
      },
      store,
      guard,
      () => presence,
    );
  }
  const wallets = data.get(walletKey);
  assert.equal((await accept()).state, "chosen");
  assert.equal(
    (
      await writeLifeHomeCheckin(
        scope,
        { type: "decline", expected: expected(), sceneEpoch: epoch },
        store,
        guard,
        () => presence,
      )
    ).state,
    "declined",
  );
  assert.equal(
    (
      await writeLifeHomeCheckin(
        scope,
        { type: "revisit", expected: expected(), sceneEpoch: epoch },
        store,
        guard,
        () => presence,
      )
    ).state,
    "offered",
  );
  assert.equal((await accept()).state, "chosen");
  const result = await writeLifeHomeCheckin(
    scope,
    {
      type: "reply",
      replyId: "practice-later",
      expected: expected(),
      sceneEpoch: epoch,
    },
    store,
    guard,
    () => presence,
  );
  assert.ok(result.state === "completed");
  assert.equal(result.topic, "practice");
  assert.equal(result.replyId, "practice-later");
  assert.equal(data.get(walletKey), wallets);
  assert.deepEqual(writes, Array(5).fill(lifeHomeCheckinKey));
});
test("current renderer location and epoch must still be valid under locks", async () => {
  const { store, expected, writes, at } = seeded();
  const wrong: Array<LifeHomeCheckinPresence | undefined> = [
    undefined,
    { ...presence, world: "dongcheng" },
    { ...presence, active: false },
    { ...presence, layered: false },
    { ...presence, navigating: true },
    { ...presence, sceneEpoch: epoch + 1 },
    { ...presence, clockPreview: false },
    { ...presence, player: { x: Number.NaN, y: 2 } },
    { ...presence, player: { x: 1.85, y: 1.61 } },
  ];
  const choice = {
    type: "choose",
    contact: "friend",
    expected: expected(),
    sceneEpoch: epoch,
  } as const;
  for (const live of wrong)
    assert.deepEqual(
      await writeLifeHomeCheckin(scope, choice, store, locks(), () => live),
      { state: "unavailable" },
    );
  // The lease can expire while an old panel is waiting for its lock.
  assert.deepEqual(
    await writeLifeHomeCheckin(scope, choice, store, undefined, () => presence),
    { state: "unavailable" },
  );
  at(15, 720);
  assert.deepEqual(
    await writeLifeHomeCheckin(scope, choice, store, locks(), () => presence),
    { state: "unavailable" },
  );
  assert.deepEqual(writes, []);
});
test("interleaved requests retain a single active choice and reject a stale profile menu", async () => {
  const { data, profile, store, expected, writes } = seeded();
  const trace: string[] = [];
  const guard = locks(trace);
  const initial = expected();
  const stale = {
    type: "choose",
    contact: "friend",
    expected: initial,
    sceneEpoch: epoch,
  } as const;
  data.set(profileKey, JSON.stringify({ ...profile, revision: 2 }));
  assert.deepEqual(
    await writeLifeHomeCheckin(scope, stale, store, guard, () => presence),
    { state: "changed" },
  );
  const choice = { ...stale, expected: expected() };
  const done = await Promise.all([
    writeLifeHomeCheckin(scope, choice, store, guard, () => presence),
    writeLifeHomeCheckin(
      scope,
      { ...choice, contact: "relative" },
      store,
      guard,
      () => presence,
    ),
  ]);
  assert.deepEqual(
    done.map((x) => x.state),
    ["chosen", "changed"],
  );
  assert.equal(expected().state, "chosen");
  assert.deepEqual(writes, [lifeHomeCheckinKey]);
  assert.deepEqual(
    trace.filter((key, i) => trace.indexOf(key) === i),
    [clockKey, walletKey, profileKey, lifeHomeCheckinKey],
  );
});
test("bad stored records fail closed and don't get replaced", async () => {
  const { data, store, expected, writes } = seeded();
  const valid = {
    type: "decline",
    expected: expected(),
    sceneEpoch: epoch,
  } as const;
  for (const raw of [
    "{ corrupt",
    JSON.stringify({
      version: 1,
      state: "completed",
      revision: 2,
      leaseId: "life-expense-apartment-lease-d1",
      day: 1,
      contact: "friend",
      replyId: "settled-in",
    }),
    JSON.stringify({
      version: 1,
      state: "declined",
      revision: 2,
      leaseId: "life-expense-apartment-lease-d2",
      day: 2,
    }),
  ]) {
    data.set(lifeHomeCheckinKey, raw);
    assert.deepEqual(readLifeHomeCheckin(scope, store), {
      state: "unavailable",
    });
    assert.deepEqual(
      await writeLifeHomeCheckin(scope, valid, store, locks(), () => presence),
      { state: "unavailable" },
    );
    assert.equal(data.get(lifeHomeCheckinKey), raw);
  }
  assert.deepEqual(writes, []);
});

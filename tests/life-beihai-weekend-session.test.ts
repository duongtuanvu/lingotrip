import assert from "node:assert/strict";
import test from "node:test";
import {
  beihaiWeekend as walk,
  type BeihaiWeekendContext,
} from "../packages/core/life-beihai-weekend.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  commitLifeBeihaiWeekend,
  inspectLifeBeihaiWeekend,
  lifeBeihaiWeekendStorageKey,
} from "../apps/web/src/life-beihai-weekend-session.ts";
import { lifeClockStorageKey } from "../apps/web/src/life-clock-storage.ts";

const start: BeihaiWeekendContext = {
  mode: "life",
  destination: "china",
  world: walk.world,
  role: "logistics",
  preview: true,
  layered: true,
  busy: false,
  player: walk.startApproach,
  actors: [{ id: walk.npc, visible: true, ...walk.start }],
};
const arrival: BeihaiWeekendContext = {
  ...start,
  player: walk.arrivalApproach,
  actors: [{ id: walk.npc, visible: true, ...walk.arrival }],
};
const accept = { type: "accept", at: walk.npc, week: 1 } as const;
const dismiss = { type: "dismiss", at: walk.npc, week: 1 } as const;
const done = { type: "complete", at: walk.lookout, week: 1 } as const;
const key = lifeBeihaiWeekendStorageKey(start)!;
function setup() {
  const clockKey = lifeClockStorageKey({
    destination: "china",
    world: walk.world,
  })!;
  const unrelated = ["lingotrip:life:wallet:v1:china", "travel:study"] as const;
  const storage = new Map(
    unrelated.map((k) => [k, "untouched"] as [string, string]),
  );
  const writes: string[] = [];
  const io = {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, value: string) => {
      writes.push(k);
      storage.set(k, value);
    },
  };
  const setTime = (min: number) =>
    storage.set(
      clockKey,
      JSON.stringify({
        version: 1,
        destination: "china",
        clock: createLifeClock(5 * 1440 + min),
      }),
    );
  setTime(610);
  return { io, storage, clockKey, unrelated, writes, setTime };
}
const lock = (before = () => {}) =>
  ({
    request: async (_name: string, fn: () => unknown) => {
      before();
      return fn();
    },
  }) as Pick<LockManager, "request">;

test("Beihai saves only the Life slot and role, and resumes after rereading storage", async () => {
  const { io, storage, writes, unrelated } = setup();
  const retail = { ...start, role: "retail" };
  assert.notEqual(lifeBeihaiWeekendStorageKey(retail), key);
  assert.equal(inspectLifeBeihaiWeekend(start, io).state, "offered");
  assert.equal(
    (await commitLifeBeihaiWeekend(accept, io, lock(), () => start)).state,
    "saved",
  );
  assert.equal(inspectLifeBeihaiWeekend(arrival, io).state, "walking");
  assert.equal(inspectLifeBeihaiWeekend(retail, io).state, "offered");
  assert.equal(
    (await commitLifeBeihaiWeekend(done, io, lock(), () => arrival)).state,
    "saved",
  );
  assert.equal(inspectLifeBeihaiWeekend(start, io).state, "completed");
  assert.equal(
    (await commitLifeBeihaiWeekend(done, io, lock(), () => arrival)).state,
    "stale",
  );
  assert.deepEqual(writes, [key, key]);
  for (const id of unrelated) assert.equal(storage.get(id), "untouched");
  assert.equal(
    inspectLifeBeihaiWeekend({ ...start, mode: "travel" }, io).state,
    "closed",
  );
});

test("queued action rereads live actor, role, clock and saved record in the lock", async () => {
  const { io, storage, writes, setTime } = setup();
  let current = start;
  const queued = (before: () => void) =>
    commitLifeBeihaiWeekend(accept, io, lock(before), () => current);
  assert.equal(
    (
      await queued(() => {
        current = { ...start, actors: [] };
      })
    ).state,
    "stale",
  );
  current = start;
  assert.equal(
    (
      await queued(() => {
        current = { ...start, role: "retail" };
      })
    ).state,
    "stale",
  );
  current = start;
  assert.equal(
    (
      await queued(() => {
        setTime(780);
      })
    ).state,
    "closed",
  );
  setTime(610);
  assert.equal(
    (
      await queued(() => {
        storage.set(key, "null");
      })
    ).state,
    "unavailable",
  );
  assert.deepEqual(writes, []);
});

test("missing locks, inaccessible storage, missing clock and malformed records never overwrite progress", async () => {
  const { io, storage, writes, clockKey } = setup();
  assert.equal(
    (await commitLifeBeihaiWeekend(accept, io, undefined, () => start)).state,
    "unavailable",
  );
  for (const garbage of [
    "null",
    "{broken",
    "{}",
    JSON.stringify({ version: 1, slot: "another-role", event: {} }),
  ]) {
    storage.set(key, garbage);
    assert.equal(inspectLifeBeihaiWeekend(start, io).state, "unavailable");
    assert.equal(
      (await commitLifeBeihaiWeekend(dismiss, io, lock(), () => start)).state,
      "unavailable",
    );
    assert.equal(storage.get(key), garbage);
  }
  storage.delete(key);
  storage.delete(clockKey);
  assert.equal(inspectLifeBeihaiWeekend(start, io).state, "unavailable");
  const denied = {
    ...io,
    getItem: () => {
      throw new Error("denied");
    },
  };
  assert.equal(inspectLifeBeihaiWeekend(start, denied).state, "unavailable");
  assert.equal(
    (await commitLifeBeihaiWeekend(accept, denied, lock(), () => start)).state,
    "unavailable",
  );
  assert.deepEqual(writes, []);
});

test("declining explicitly saves once; a copy cannot change the event's slot", async () => {
  const { io, storage, writes } = setup();
  assert.equal(
    (await commitLifeBeihaiWeekend(dismiss, io, lock(), () => start)).state,
    "saved",
  );
  assert.equal(inspectLifeBeihaiWeekend(start, io).state, "dismissed");
  const retail = { ...start, role: "retail" };
  storage.set(lifeBeihaiWeekendStorageKey(retail)!, storage.get(key)!);
  assert.equal(inspectLifeBeihaiWeekend(retail, io).state, "unavailable");
  assert.deepEqual(writes, [key]);
});

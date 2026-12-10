import assert from "node:assert/strict";
import test from "node:test";
import {
  readStudentOrientation,
  studentOrientationKey,
  writeStudentOrientation,
} from "../apps/web/src/life-student-orientation-storage.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  advanceStudentOrientation,
  type StudentOrientationAction,
  type StudentOrientationStage,
} from "../packages/core/life-student-orientation.ts";

const scope = {
  destination: "china",
  world: "courtyard",
  role: "student",
} as const;
const clockKey = "lingotrip:life:clock:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const walkKey = "lingotrip:life:walk:v1:china";
const morning = createLifeClock(540);
const laterMorning = createLifeClock(1440 + 540);
const actions = {
  receive: { type: "receive", entity: "lan" },
  read: { type: "read-notice", entity: "meeting-notice" },
  collect: { type: "collect-materials", entity: "class-materials" },
  correct: { type: "check-in", entity: "lan", time: "10:00" },
  wrong: { type: "check-in", entity: "lan", time: "11:00" },
} as const;

test("student orientation is a scoped weekday study activity with physical step guards", () => {
  for (const other of [
    { ...scope, destination: "uk" } as const,
    { ...scope, world: "station" } as const,
    { ...scope, role: "hospitality" } as const,
  ]) {
    assert.equal(
      advanceStudentOrientation(other, morning, "start", actions.receive).state,
      "locked",
    );
  }
  for (const clock of [
    undefined,
    createLifeClock(539),
    createLifeClock(720),
    createLifeClock(5 * 1440 + 540),
  ]) {
    assert.equal(
      advanceStudentOrientation(scope, clock, "start", actions.receive).state,
      "inactive",
    );
  }
  assert.deepEqual(
    advanceStudentOrientation(scope, morning, "start", actions.receive),
    { state: "ready", stage: "received" },
  );
  assert.equal(
    advanceStudentOrientation(scope, morning, "received", actions.collect)
      .state,
    "changed",
  );
  assert.equal(
    advanceStudentOrientation(scope, morning, "received", {
      type: "read-notice",
      entity: "class-materials",
    } as unknown as StudentOrientationAction).state,
    "changed",
  );
  assert.equal(
    advanceStudentOrientation(
      scope,
      morning,
      "materials-collected",
      actions.wrong,
    ).state,
    "incorrect",
  );
  assert.equal(
    advanceStudentOrientation(scope, morning, "completed", actions.receive)
      .state,
    "changed",
  );
});

test("the save survives a return on a later study day; wrong time and repeated submission never write", async () => {
  const map = new Map([
    [walletKey, "original-wallet"],
    [travelKey, "original-travel"],
    [walkKey, "original-walk"],
  ]);
  const writes: string[] = [];
  const storage = () => ({
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      writes.push(key);
      map.set(key, value);
    },
  });
  const pending = new Map<string, Promise<unknown>>();
  const locks = {
    request<T>(key: string, run: () => T | PromiseLike<T>): Promise<T> {
      const result = (pending.get(key) ?? Promise.resolve()).then(run);
      pending.set(
        key,
        result.catch(() => {}),
      );
      return result;
    },
  } as Pick<LockManager, "request">;
  const setClock = (clock: ReturnType<typeof createLifeClock>) =>
    map.set(
      clockKey,
      JSON.stringify({ version: 1, destination: "china", clock }),
    );
  const write = (
    time: typeof morning,
    stage: StudentOrientationStage,
    action: StudentOrientationAction,
  ) => writeStudentOrientation(scope, time, stage, action, storage(), locks);

  assert.deepEqual(readStudentOrientation(scope, storage()), {
    state: "ready",
    stage: "start",
  });
  assert.equal(
    (await write(morning, "start", actions.receive)).state,
    "inactive",
  );
  setClock(morning);
  assert.deepEqual(await write(morning, "start", actions.receive), {
    state: "ready",
    stage: "received",
  });
  setClock(createLifeClock(720));
  assert.equal(
    (await write(morning, "received", actions.read)).state,
    "inactive",
  );
  assert.deepEqual(readStudentOrientation(scope, storage()), {
    state: "ready",
    stage: "received",
  });
  setClock(laterMorning);
  const preservedClock = map.get(clockKey);
  assert.deepEqual(await write(laterMorning, "received", actions.read), {
    state: "ready",
    stage: "notice-read",
  });
  assert.deepEqual(await write(laterMorning, "notice-read", actions.collect), {
    state: "ready",
    stage: "materials-collected",
  });
  assert.equal(
    (await write(laterMorning, "materials-collected", actions.wrong)).state,
    "incorrect",
  );
  const results = await Promise.all([
    write(laterMorning, "materials-collected", actions.correct),
    write(laterMorning, "materials-collected", actions.correct),
  ]);
  assert.deepEqual(results, [
    { state: "ready", stage: "completed" },
    { state: "changed" },
  ]);
  assert.deepEqual(readStudentOrientation(scope, storage()), {
    state: "ready",
    stage: "completed",
  });
  assert.deepEqual(writes, Array(4).fill(studentOrientationKey));
  assert.equal(map.get(walletKey), "original-wallet");
  assert.equal(map.get(travelKey), "original-travel");
  assert.equal(map.get(walkKey), "original-walk");
  assert.equal(map.get(clockKey), preservedClock);

  map.set(studentOrientationKey, '{"version":2,"stage":"received"}');
  assert.deepEqual(readStudentOrientation(scope, storage()), {
    state: "invalid",
  });
  assert.equal(
    (await write(laterMorning, "received", actions.read)).state,
    "invalid",
  );
  assert.equal(
    map.get(studentOrientationKey),
    '{"version":2,"stage":"received"}',
  );
  assert.equal(
    (
      await writeStudentOrientation(
        scope,
        laterMorning,
        "received",
        actions.read,
        storage(),
        undefined,
      )
    ).state,
    "unavailable",
  );
});

import assert from "node:assert/strict";
import test from "node:test";
import { lifeClockStorageKey } from "../apps/web/src/life-clock-storage.ts";
import {
  retailKey,
  retailSubstituteKey,
  writeRetailSubstitute,
} from "../apps/web/src/life-retail-storage.ts";
import {
  readRetailRefusal,
  retailRefusalKey,
  writeRetailRefusal,
} from "../apps/web/src/life-retail-refusal-storage.ts";
import { retailRefusalTargets as at } from "../packages/core/life-retail-refusal.ts";

const scope = {
  mode: "life",
  destination: "china",
  world: at.world,
  role: "retail",
} as const;
const receive = { type: "receive", at: at.manager } as const;
const clockKey = lifeClockStorageKey(scope)!;
function fixture() {
  const values = new Map([
    [retailKey, JSON.stringify({ version: 1, day: 1, stage: "handed-over" })],
  ]);
  const writes: string[] = [];
  const order: string[] = [];
  const queue = new Map<string, Promise<unknown>>();
  const locks = {
    request: (name: string, work: () => unknown) => {
      const task = (queue.get(name) ?? Promise.resolve()).then(() => {
        order.push(name);
        return work();
      });
      queue.set(
        name,
        task.catch(() => undefined),
      );
      return task;
    },
  } as Pick<LockManager, "request">;
  const io = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      writes.push(key);
      values.set(key, value);
    },
  };
  const h11 = (action: Parameters<typeof writeRetailSubstitute>[2]) =>
    writeRetailSubstitute(scope, 1, action, io, locks);
  const refusal = (action: Parameters<typeof writeRetailRefusal>[2], day = 1) =>
    writeRetailRefusal(scope, day, action, io, locks);
  return { h11, refusal, values, writes, order, io };
}

test("actual H11 transitions unlock H21 only after the first customer handoff", async () => {
  const { h11, refusal, values, writes, order, io } = fixture();
  assert.equal(readRetailRefusal(scope, io).state, "prerequisite");
  for (const action of [
    { type: "request", at: at.manager },
    { type: "check-stock", at: at.shelf },
    { type: "offer", at: at.counter, choice: "two-water" },
    { type: "pack", at: at.shelf },
  ] as const) {
    assert.equal((await h11(action)).state, "saved");
    assert.equal((await refusal(receive)).state, "prerequisite");
  }
  assert.equal((await h11({ type: "handoff", at: at.counter })).state, "saved");
  const original = values.get(retailSubstituteKey);
  order.length = 0;
  writes.length = 0;
  assert.deepEqual(
    (await Promise.all([refusal(receive), refusal(receive)])).map(
      ({ state }) => state,
    ),
    ["saved", "stale"],
  );
  assert.deepEqual(order, [
    clockKey,
    retailKey,
    retailRefusalKey,
    clockKey,
    retailKey,
    retailRefusalKey,
  ]);
  assert.equal(
    (await refusal({ type: "check-stock", at: at.shelf })).state,
    "saved",
  );
  assert.equal(
    (await refusal({ type: "offer", at: at.counter, choice: "two-water" }))
      .state,
    "saved",
  );
  const reload = readRetailRefusal(scope, io);
  assert.equal(reload.state === "ready" && reload.stage, "declined");
  assert.equal(
    (await refusal({ type: "confirm", at: at.counter, choice: "charge-water" }))
      .state,
    "customer-declined",
  );
  assert.equal(
    (
      await refusal({
        type: "confirm",
        at: at.counter,
        choice: "alternateConfirm",
      })
    ).state,
    "saved",
  );
  assert.equal(values.get(retailSubstituteKey), original);
  assert.deepEqual(writes, Array<string>(4).fill(retailRefusalKey));
});

test("pinning the observed day rejects stale callbacks and malformed or replaced H11 state", async () => {
  const { refusal, values, writes, io } = fixture();
  values.set(
    retailSubstituteKey,
    JSON.stringify({
      version: 1,
      qualifiedDay: 1,
      startedDay: 1,
      stage: "handed-over",
    }),
  );
  assert.equal(readRetailRefusal(scope, io).state, "ready");
  values.set(
    clockKey,
    JSON.stringify({
      version: 1,
      destination: "china",
      clock: { version: 1, elapsedMinutes: 1920 },
    }),
  );
  assert.equal((await refusal(receive)).state, "closed");
  values.set(retailSubstituteKey, "!corrupt");
  assert.equal((await refusal(receive, 2)).state, "unavailable");
  assert.deepEqual(writes, []);
});

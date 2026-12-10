import assert from "node:assert/strict";
import test from "node:test";
import { lifeClockStorageKey } from "../apps/web/src/life-clock-storage.ts";
import { factoryQualityKey } from "../apps/web/src/life-factory-quality-storage.ts";
import {
  factoryQuarantineKey,
  readFactoryQuarantine,
  writeFactoryQuarantine,
} from "../apps/web/src/life-factory-quarantine-storage.ts";
import { factoryQuarantineTargets as targets } from "../packages/core/life-factory-quarantine.ts";

const scope = {
  mode: "life",
  destination: "china",
  world: targets.world,
  role: "factory",
} as const;
const receive = { type: "receive", at: targets.supervisor } as const;
const completion = JSON.stringify({
  version: 1,
  attempt: null,
  completion: { version: 1, day: 1, stage: "reported" },
});
function harness() {
  const values = new Map([[factoryQualityKey, completion]]);
  const acquired: string[] = [];
  const writes: string[] = [];
  const io = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      writes.push(key);
      values.set(key, value);
    },
  };
  const queue = new Map<string, Promise<unknown>>();
  const locks = {
    request: (key: string, work: () => unknown) => {
      const job = (queue.get(key) ?? Promise.resolve()).then(() => {
        acquired.push(key);
        return work();
      });
      queue.set(
        key,
        job.catch(() => undefined),
      );
      return job;
    },
  } as Pick<LockManager, "request">;
  return { values, acquired, writes, io, locks };
}

test("H19 uses ordered locks, resumes saved stages and commits one replayed action", async () => {
  const { io, locks, acquired, writes, values } = harness();
  const run = (action: Parameters<typeof writeFactoryQuarantine>[2]) =>
    writeFactoryQuarantine(scope, 1, action, io, locks);
  const start = await Promise.all([run(receive), run(receive)]);
  assert.deepEqual(
    start.map(({ state }) => state),
    ["progress", "stale"],
  );
  const order = [
    lifeClockStorageKey(scope),
    factoryQualityKey,
    factoryQuarantineKey,
  ];
  assert.deepEqual(acquired, [...order, ...order]);
  assert.equal(
    (await run({ type: "pick", at: targets.bench, box: 2 })).state,
    "wrong-box",
  );
  assert.equal(
    (await run({ type: "pick", at: targets.bench, box: 1 })).state,
    "progress",
  );
  const reload = readFactoryQuarantine(scope, io);
  assert.equal(reload.state === "ready" && reload.record?.stage, "carrying");
  assert.equal(
    (await run({ type: "park", at: targets.zone })).state,
    "progress",
  );
  const report = {
    type: "report",
    at: targets.supervisor,
    decision: "ask-supervisor",
    wording: "alternateReport",
  } as const;
  assert.deepEqual(
    (await Promise.all([run(report), run(report)])).map(({ state }) => state),
    ["progress", "already-reported"],
  );
  assert.deepEqual(writes, Array<string>(4).fill(factoryQuarantineKey));
  assert.equal(values.get(factoryQualityKey), completion);
});

test("locked prerequisite, stale day, missing locks and corrupt follow-up fail without writes", async () => {
  const { io, locks, values, writes } = harness();
  assert.equal(
    (await writeFactoryQuarantine(scope, 2, receive, io, locks)).state,
    "stale",
  );
  assert.equal(
    (await writeFactoryQuarantine(scope, 1, receive, io)).state,
    "unavailable",
  );
  // Disappear after the UI read but before the locked write.
  assert.equal(readFactoryQuarantine(scope, io).state, "ready");
  values.delete(factoryQualityKey);
  assert.equal(
    (await writeFactoryQuarantine(scope, 1, receive, io, locks)).state,
    "prerequisite",
  );
  values.set(factoryQualityKey, completion);
  values.set(factoryQuarantineKey, "corrupt");
  assert.equal(
    (await writeFactoryQuarantine(scope, 1, receive, io, locks)).state,
    "unavailable",
  );
  assert.deepEqual(writes, []);
});

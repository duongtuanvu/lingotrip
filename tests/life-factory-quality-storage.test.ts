import assert from "node:assert/strict";
import test from "node:test";
import {
  factoryQualityKey,
  readFactoryQuality,
  writeFactoryQuality,
} from "../apps/web/src/life-factory-quality-storage.ts";
import { factoryQualityTargets as targets } from "../packages/core/life-factory-quality.ts";

const scope = {
  mode: "life",
  destination: "china",
  world: targets.world,
  role: "factory",
} as const;
const receive = { type: "receive", at: targets.supervisor } as const;
const storage = () => {
  const values = new Map([["lingotrip:life:wallet:v1:china", "untouched"]]);
  const io = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (k: string, v: string) => void values.set(k, v),
  };
  const queue = new Map<string, Promise<unknown>>();
  const locks = {
    request: (name: string, work: () => unknown) => {
      const job = (queue.get(name) ?? Promise.resolve()).then(work);
      queue.set(
        name,
        job.catch(() => undefined),
      );
      return job;
    },
  } as Pick<LockManager, "request">;
  return { io, locks, values };
};

test("saved factory attempt resumes and concurrent completion writes are idempotent", async () => {
  const { io, locks, values } = storage();
  const act = (action: Parameters<typeof writeFactoryQuality>[2]) =>
    writeFactoryQuality(scope, 1, action, io, locks);
  assert.equal((await act(receive)).state, "progress");
  for (const box of [1, 2, 3, 4] as const)
    assert.equal(
      (await act({ type: "inspect", at: targets.bench, box })).state,
      "progress",
    );
  const ready = readFactoryQuality(scope, io);
  assert(ready.state === "ready");
  assert.equal(ready.attempt?.inspectedMask, 15);
  const report = {
    type: "report",
    at: targets.supervisor,
    total: 4,
    mismatches: 1,
    mismatchedBox: 1,
    reason: "wrong-label-color",
    wording: "standard",
  } as const;
  const finish = await Promise.all([act(report), act(report)]);
  assert.deepEqual(finish.map((r) => r.state).sort(), [
    "already-reported",
    "completed",
  ]);
  assert.deepEqual(JSON.parse(values.get(factoryQualityKey)!), {
    version: 1,
    attempt: null,
    completion: { version: 1, day: 1, stage: "reported" },
  });
  assert.equal(values.get("lingotrip:life:wallet:v1:china"), "untouched");
});

test("out-of-scope, closed, corrupt and unavailable saves never write", async () => {
  const { io, locks, values } = storage();
  assert.equal(
    (
      await writeFactoryQuality(
        { ...scope, role: "logistics" },
        1,
        receive,
        io,
        locks,
      )
    ).state,
    "closed",
  );
  assert.equal(
    (await writeFactoryQuality(scope, 1, receive, io)).state,
    "unavailable",
  );
  values.set(factoryQualityKey, "unreadable");
  assert.equal(
    (await writeFactoryQuality(scope, 1, receive, io, locks)).state,
    "unavailable",
  );
  assert.equal(values.get(factoryQualityKey), "unreadable");
});

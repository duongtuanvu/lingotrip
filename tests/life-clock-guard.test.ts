import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  loadLifeClock,
  lifeClockStorageKey,
  saveLifeClock,
  savePassiveLifeClock,
} from "../apps/web/src/life-clock-storage.ts";

const scope = { destination: "china", world: "hotel" } as const;
const key = lifeClockStorageKey(scope)!;
const snapshot = (elapsed: number) =>
  JSON.stringify({
    version: 1,
    destination: "china",
    clock: createLifeClock(elapsed),
  });

function memory(raw?: string) {
  const data = new Map<string, string>();
  if (raw !== undefined) data.set(key, raw);
  const writes: { key: string; value: string }[] = [];
  const storage = {
    getItem: (name: string) => data.get(name) ?? null,
    setItem: (name: string, value: string) => {
      writes.push({ key: name, value });
      data.set(name, value);
    },
  };
  return { data, writes, storage };
}

function queuedLock() {
  let release = () => {};
  let tail: Promise<unknown> = new Promise<void>((resolve) => {
    release = resolve;
  });
  let holding = false;
  const locks = {
    request(name: string, task: () => unknown) {
      assert.equal(name, key);
      const next = tail.then(() => {
        assert(!holding, "one writer at a time");
        holding = true;
        try {
          return task();
        } finally {
          holding = false;
        }
      });
      tail = next.catch(() => undefined);
      return next;
    },
  } as unknown as Pick<LockManager, "request">;
  return { locks, release, isHolding: () => holding };
}

test("foreground lost after scheduling but before lock acquisition skips without touching storage", async () => {
  for (const start of [undefined, snapshot(480)]) {
    const { data, writes, storage } = memory(start);
    const { locks, release, isHolding } = queuedLock();
    let active = true;
    let checks = 0;
    const result = savePassiveLifeClock(
      scope,
      createLifeClock(481),
      start === undefined ? null : 480,
      storage,
      locks,
      () => {
        assert(isHolding());
        checks++;
        return active;
      },
    );
    await Promise.resolve();
    assert.equal(
      checks,
      0,
      "guard is not sampled while a save is still queued",
    );
    active = false;
    release();
    assert.deepEqual(await result, { state: "skipped" });
    assert.equal(checks, 1);
    assert.deepEqual(writes, []);
    assert.equal(data.get(key), start);
  }
});

test("a manual wait wins the shared CAS and cannot be overwritten by a queued passive tick", async () => {
  const { writes, storage } = memory(snapshot(480));
  const { locks, release } = queuedLock();
  const manual = saveLifeClock(
    scope,
    createLifeClock(495),
    480,
    storage,
    locks,
  );
  let checks = 0;
  const passive = savePassiveLifeClock(
    { ...scope, world: "market" },
    createLifeClock(481),
    480,
    storage,
    locks,
    () => {
      checks++;
      return true;
    },
  );
  release();
  assert.deepEqual(await manual, {
    state: "saved",
    clock: createLifeClock(495),
  });
  assert.deepEqual(await passive, { state: "changed" });
  assert.equal(checks, 0, "obsolete snapshots never reach the commit guard");
  assert.deepEqual(writes, [{ key, value: snapshot(495) }]);
});

test("an enabled passive write checks foreground after the authoritative read inside the lock", async () => {
  const { data, writes, storage } = memory(snapshot(480));
  const { locks, release, isHolding } = queuedLock();
  let read = false;
  let checked = false;
  const result = savePassiveLifeClock(
    scope,
    createLifeClock(483),
    480,
    {
      getItem(name) {
        assert(isHolding());
        read = true;
        return storage.getItem(name);
      },
      setItem(name, value) {
        assert(isHolding() && read && checked);
        storage.setItem(name, value);
      },
    },
    locks,
    () => {
      assert(isHolding() && read);
      checked = true;
      return true;
    },
  );
  release();
  assert.deepEqual(await result, {
    state: "saved",
    clock: createLifeClock(483),
  });
  assert.deepEqual(writes, [{ key, value: snapshot(483) }]);
  assert.equal(data.get(key), snapshot(483));
});

test("unsupported, corrupt and unreadable saves cannot be converted into new writes", async () => {
  for (const start of [
    "{",
    '{"version":3,"clock":{"version":1,"elapsedMinutes":480}}',
  ]) {
    const { data, writes, storage } = memory(start);
    const { locks, release } = queuedLock();
    release();
    assert.deepEqual(
      await savePassiveLifeClock(
        scope,
        createLifeClock(481),
        null,
        storage,
        locks,
        () => assert.fail("invalid save reached commit guard"),
      ),
      { state: "invalid" },
    );
    assert.deepEqual(
      await savePassiveLifeClock(
        { ...scope, world: "absent" },
        createLifeClock(481),
        null,
        storage,
        locks,
        () => assert.fail("invalid scope reached commit guard"),
      ),
      { state: "invalid" },
    );
    assert.deepEqual(writes, []);
    assert.equal(data.get(key), start);
  }

  const { writes, storage } = memory(snapshot(480));
  const { locks, release } = queuedLock();
  release();
  assert.deepEqual(
    await savePassiveLifeClock(
      scope,
      createLifeClock(481),
      480,
      storage,
      undefined,
      () => assert.fail("missing locks reached commit guard"),
    ),
    { state: "unavailable" },
  );
  assert.deepEqual(
    await savePassiveLifeClock(
      scope,
      createLifeClock(481),
      480,
      storage,
      locks,
      () => {
        throw new Error("lifecycle no longer readable");
      },
    ),
    { state: "unavailable" },
  );
  assert.deepEqual(
    await savePassiveLifeClock(
      scope,
      createLifeClock(481),
      480,
      {
        ...storage,
        getItem() {
          throw new Error("read blocked");
        },
      },
      locks,
      () => assert.fail("blocked read reached commit guard"),
    ),
    { state: "unavailable" },
  );
  assert.deepEqual(loadLifeClock(scope, storage), {
    state: "saved",
    clock: createLifeClock(480),
  });
  assert.deepEqual(writes, []);
});

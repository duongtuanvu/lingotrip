import assert from "node:assert/strict";
import test from "node:test";
import {
  loadLifeClock,
  saveLifeClock,
} from "../apps/web/src/life-clock-storage.ts";
import {
  advanceLifeClock,
  createLifeClock,
} from "../packages/core/life-clock.ts";

const hotel = { destination: "china", world: "hotel" } as const;
const market = { destination: "china", world: "market" } as const;
const london = { destination: "uk", world: "london-tube" } as const;
const clockKey = "lingotrip:life:clock:v1:china";

function ports() {
  const old = new Map([
    ["lingotrip:life:character:v1:china", "existing character"],
    ["lingotrip:life:walk:v1:china", "existing walk"],
    ["lingotrip:profile:v1", "existing travel profile"],
    ["lingotrip:profile:v1:london", "existing London profile"],
  ]);
  const data = new Map(old);
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
  let queue: Promise<unknown> = Promise.resolve();
  const requested: string[] = [];
  const locks = {
    request<T>(key: string, callback: () => T): Promise<T> {
      requested.push(key);
      const next = queue.then(() => callback());
      queue = next.catch(() => undefined);
      return next;
    },
  } as Pick<LockManager, "request">;
  return { old, data, storage, locks, requested };
}

test("Life clock survives portal movement, stays isolated by destination, and leaves old saves intact", async () => {
  const { old, data, storage, locks } = ports();
  assert.deepEqual(loadLifeClock(hotel, storage), { state: "empty" });
  const time = createLifeClock(8 * 60 + 35);
  assert.deepEqual(await saveLifeClock(hotel, time, null, storage, locks), {
    state: "saved",
    clock: time,
  });
  assert.deepEqual(loadLifeClock(market, storage), {
    state: "saved",
    clock: time,
  });
  assert.deepEqual(loadLifeClock(london, storage), { state: "empty" });
  const other = createLifeClock(12 * 60);
  assert.equal(
    (await saveLifeClock(london, other, null, storage, locks)).state,
    "saved",
  );
  assert.deepEqual(loadLifeClock(london, storage), {
    state: "saved",
    clock: other,
  });
  assert.deepEqual(loadLifeClock(market, storage), {
    state: "saved",
    clock: time,
  });
  for (const [key, value] of old) assert.equal(data.get(key), value);
  assert.equal(data.size, old.size + 2);
});

test("unowned and unknown worlds cannot read or write any storage key", async () => {
  const { old, data, locks, requested } = ports();
  const wrong = [
    { ...hotel, world: london.world },
    { ...london, world: market.world },
    { ...hotel, world: "missing" },
  ];
  let calls = 0;
  const storage = {
    getItem: () => {
      calls++;
      return null;
    },
    setItem: () => {
      calls++;
    },
  };
  for (const scope of wrong) {
    assert.equal(loadLifeClock(scope, storage).state, "invalid");
    assert.equal(
      (await saveLifeClock(scope, createLifeClock(), null, storage, locks))
        .state,
      "invalid",
    );
  }
  assert.equal(calls, 0);
  assert.deepEqual(requested, []);
  assert.deepEqual(data, old);
});

test("corrupt, misowned, and unknown-version records are never overwritten", async () => {
  const { data, storage, locks } = ports();
  for (const bad of [
    "",
    "not-json",
    "null",
    '{"version":1,"clock":{"version":1,"elapsedMinutes":30}}',
    '{"version":1,"destination":"uk","clock":{"version":1,"elapsedMinutes":30}}',
    '{"version":2,"destination":"china","clock":{"version":1,"elapsedMinutes":30}}',
    '{"version":1,"destination":"china","clock":{"version":2,"elapsedMinutes":30}}',
    '{"version":1,"destination":"china","clock":{"version":1,"elapsedMinutes":-1}}',
  ]) {
    data.set(clockKey, bad);
    assert.equal(loadLifeClock(hotel, storage).state, "invalid");
    assert.equal(
      (await saveLifeClock(hotel, createLifeClock(), null, storage, locks))
        .state,
      "invalid",
    );
    assert.equal(data.get(clockKey), bad);
  }
});

test("one stale tab loses a race and a backward write is rejected", async () => {
  const { storage, locks, requested } = ports();
  const current = createLifeClock(500);
  const next = advanceLifeClock(current, 10);
  assert.equal(
    (await saveLifeClock(hotel, current, null, storage, locks)).state,
    "saved",
  );
  const concurrent = await Promise.all([
    saveLifeClock(hotel, next, current.elapsedMinutes, storage, locks),
    saveLifeClock(
      market,
      advanceLifeClock(current, 20),
      current.elapsedMinutes,
      storage,
      locks,
    ),
  ]);
  assert.deepEqual(
    concurrent.map((r) => r.state),
    ["saved", "changed"],
  );
  assert.equal(
    (await saveLifeClock(market, current, next.elapsedMinutes, storage, locks))
      .state,
    "invalid",
  );
  assert.deepEqual(loadLifeClock(hotel, storage), {
    state: "saved",
    clock: next,
  });
  assert.deepEqual(requested, [clockKey, clockKey, clockKey]);
});

test("an unavailable lock, denied storage read or denied write cannot claim success", async () => {
  const { storage, locks } = ports();
  const time = createLifeClock();
  let writes = 0;
  const deniedRead = {
    getItem: () => {
      throw new Error("storage denied");
    },
    setItem: () => {
      writes++;
    },
  };
  assert.equal(loadLifeClock(hotel, deniedRead).state, "unavailable");
  assert.equal(
    (await saveLifeClock(hotel, time, null, deniedRead, locks)).state,
    "unavailable",
  );
  assert.equal(writes, 0);
  assert.equal(
    (await saveLifeClock(hotel, time, null, storage, undefined)).state,
    "unavailable",
  );
  assert.equal(
    (
      await saveLifeClock(
        hotel,
        time,
        null,
        {
          ...storage,
          setItem: () => {
            throw new Error("quota");
          },
        },
        locks,
      )
    ).state,
    "unavailable",
  );
  assert.equal(loadLifeClock(hotel, storage).state, "empty");
});

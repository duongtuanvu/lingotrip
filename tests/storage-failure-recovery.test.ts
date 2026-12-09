import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import { test } from "node:test";
import { withProgressStore } from "../apps/web/src/progress-store.ts";
import { experienceStorageKey } from "../packages/core/experiences.ts";
import { persist, restore } from "../apps/web/src/save.ts";
import { fresh } from "../packages/core/profile.ts";

function replaceGlobal(name: string, value: unknown) {
  const saved = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, { configurable: true, value });
  return () => {
    if (saved) Object.defineProperty(globalThis, name, saved);
    else Reflect.deleteProperty(globalThis, name);
  };
}

test("a blocked browser database restores from the existing backup without waiting", async (t) => {
  const request = { onblocked: null as null | (() => void) };
  const backup = { ...fresh("pek-arrivals"), name: "An Nhiên" };
  t.after(replaceGlobal("indexedDB", { open: () => request }));
  t.after(
    replaceGlobal("localStorage", {
      getItem: () => JSON.stringify({ at: 44, profile: backup }),
    }),
  );
  const result = restore("beijing", "");
  request.onblocked?.();
  const value = await Promise.race([result, setImmediate("pending")]);
  assert.notEqual(
    value,
    "pending",
    "blocked IDB must not leave restoration pending",
  );
  assert.equal(typeof value === "string" ? value : value.name, backup.name);
});

function controlledStore() {
  let expire!: () => void;
  const calls = {
    cancelled: 0,
    opened: 0,
    transactions: 0,
    closes: 0,
    aborts: 0,
    storesCreated: 0,
    stored: 0,
  };
  const request = { result: "new progress" };
  const objectStore = {
    put: () => {
      calls.stored++;
      return request;
    },
  };
  type Callback = null | (() => void);
  const transaction = {
    abort: () => {
      calls.aborts++;
      transaction.onabort?.();
    },
    objectStore: () => objectStore,
    error: null,
    oncomplete: null as Callback,
    onabort: null as Callback,
    onerror: null as Callback,
  };
  const database = {
    close: () => {
      calls.closes++;
    },
    transaction: () => {
      calls.transactions++;
      return transaction;
    },
    createObjectStore: () => {
      calls.storesCreated++;
    },
  };
  const open = {
    result: database,
    transaction: null as typeof transaction | null,
    error: null,
    onblocked: null as Callback,
    onerror: null as Callback,
    onsuccess: null as Callback,
    onupgradeneeded: null as Callback,
  };
  const dependencies = {
    open: () => {
      calls.opened++;
      return open as unknown as IDBOpenDBRequest;
    },
    deadline: (callback: () => void) => {
      expire = callback;
      return () => {
        calls.cancelled++;
      };
    },
  };
  return {
    open,
    database,
    transaction,
    calls,
    dependencies,
    expire: () => expire(),
  };
}

test("silent open rejects on a deterministic deadline and never writes on late success", async () => {
  const fixture = controlledStore();
  const result = withProgressStore(
    "readwrite",
    (s) => s.put("progress"),
    fixture.dependencies,
  );
  fixture.expire();
  await assert.rejects(result, /timed out/u);
  fixture.open.transaction = fixture.transaction;
  fixture.open.onupgradeneeded?.();
  assert.equal(fixture.calls.aborts, 1);
  assert.equal(fixture.calls.storesCreated, 0);
  fixture.open.onsuccess?.();
  assert.equal(fixture.calls.transactions, 0);
  assert.equal(fixture.calls.stored, 0);
  assert.equal(fixture.calls.closes, 1);
  assert.equal(fixture.calls.cancelled, 1);
});

test("deadline aborts an already active transaction and late completion changes nothing", async () => {
  const fixture = controlledStore();
  const result = withProgressStore(
    "readwrite",
    (s) => s.put("progress"),
    fixture.dependencies,
  );
  fixture.open.onsuccess?.();
  assert.equal(fixture.calls.stored, 1);
  fixture.expire();
  fixture.transaction.oncomplete?.();
  await assert.rejects(result, /timed out/u);
  assert.equal(fixture.calls.aborts, 1);
  assert.equal(fixture.calls.closes, 1);
  assert.equal(fixture.calls.cancelled, 1);
});

test("deadline aborts an already active schema creation transaction", async () => {
  const fixture = controlledStore();
  const result = withProgressStore(
    "readonly",
    (s) => s.get("progress"),
    fixture.dependencies,
  );
  fixture.open.transaction = fixture.transaction;
  fixture.open.onupgradeneeded?.();
  assert.equal(fixture.calls.storesCreated, 1);
  fixture.expire();
  await assert.rejects(result, /timed out/u);
  assert.equal(fixture.calls.aborts, 1);
  assert.equal(fixture.calls.transactions, 0);
});

test("transaction creation throwing inside onsuccess rejects and closes the handle", async () => {
  const fixture = controlledStore();
  fixture.database.transaction = () => {
    throw new Error("transaction unavailable");
  };
  const result = withProgressStore(
    "readonly",
    (s) => s.get("progress"),
    fixture.dependencies,
  );
  fixture.open.onsuccess?.();
  await assert.rejects(result, /transaction unavailable/u);
  assert.equal(fixture.calls.closes, 1);
  assert.equal(fixture.calls.cancelled, 1);
});

test("request creation throwing inside onsuccess aborts the transaction", async () => {
  const fixture = controlledStore();
  const result = withProgressStore(
    "readwrite",
    () => {
      throw new Error("request creation unavailable");
    },
    fixture.dependencies,
  );
  fixture.open.onsuccess?.();
  await assert.rejects(result, /request creation unavailable/u);
  assert.equal(fixture.calls.aborts, 1);
  assert.equal(fixture.calls.closes, 1);
  assert.equal(fixture.calls.cancelled, 1);
});

test("progress succeeds only on transaction completion and cancels its deadline", async () => {
  const fixture = controlledStore();
  const result = withProgressStore(
    "readwrite",
    (s) => s.put("progress"),
    fixture.dependencies,
  );
  fixture.open.onsuccess?.();
  assert.equal(
    await Promise.race([result, setImmediate("pending")]),
    "pending",
  );
  fixture.transaction.oncomplete?.();
  assert.equal(await result, "new progress");
  assert.equal(fixture.calls.closes, 1);
  assert.equal(fixture.calls.cancelled, 1);
  // A callback already queued while clearTimeout runs must not undo success.
  fixture.expire();
  assert.equal(fixture.calls.aborts, 0);
});

test("persist reports the existing local backup result when IDB.open throws", async (t) => {
  const writes = new Map<string, string>();
  let mayWrite = true;
  t.after(
    replaceGlobal("indexedDB", {
      open: () => {
        throw new Error("storage unavailable");
      },
    }),
  );
  t.after(
    replaceGlobal("localStorage", {
      setItem: (key: string, value: string) => {
        if (!mayWrite) throw new Error("storage denied");
        writes.set(key, value);
      },
    }),
  );
  const profile = { ...fresh("london-tube"), name: "Jamie" };
  assert.equal(await persist(profile, "london"), true);
  const expectedKey = experienceStorageKey("lingotrip:profile:v1", "london");
  assert.deepEqual([...writes.keys()], [expectedKey]);
  assert.deepEqual(JSON.parse(writes.get(expectedKey) ?? "").profile, profile);
  assert.equal(await persist(profile, "beijing"), false);
  mayWrite = false;
  assert.equal(await persist(profile, "london"), false);
});

test("restore keeps newest valid save and rejects progress from another experience", async (t) => {
  const fixture = controlledStore();
  const local = { ...fresh("london-cafe"), name: "Jamie" };
  let durable = {
    profile: { ...fresh("london-tube"), name: "Morgan" },
    at: 101,
  };
  const reads: string[] = [];
  const expectedKey = experienceStorageKey("lingotrip:profile:v1", "london");
  t.after(
    replaceGlobal("localStorage", {
      getItem: (key: string) => {
        reads.push(key);
        return JSON.stringify({ profile: local, at: 100 });
      },
    }),
  );
  const objectStore = {
    get: (key: string) => {
      reads.push(key);
      return { result: durable };
    },
  };
  t.after(
    replaceGlobal("indexedDB", {
      open: () => {
        const active = {
          objectStore: () => objectStore,
          oncomplete: () => {},
          abort: () => {},
        };
        const open = {
          onsuccess: () => {},
          result: { close: fixture.database.close, transaction: () => active },
        };
        queueMicrotask(() => {
          open.onsuccess();
          active.oncomplete();
        });
        return open;
      },
    }),
  );
  assert.equal((await restore("london", "")).name, "Morgan");
  durable = { ...durable, at: 100 };
  assert.equal((await restore("london", "")).name, local.name);
  durable = { profile: { ...fresh("market"), name: "An Nhiên" }, at: 102 };
  assert.equal((await restore("london", "")).name, local.name);
  assert.deepEqual(reads, Array(6).fill(expectedKey));
});

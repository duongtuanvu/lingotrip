import assert from "node:assert/strict";
import test from "node:test";
import {
  inspectLifeStay,
  submitLifeStay,
} from "../apps/web/src/life-lodging-actions.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";

const hotel = { destination: "china", world: "hotel" } as const;
const room = { destination: "china", world: "hotel-guest-room" } as const;
const walletKey = "lingotrip:life:wallet:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
function setup() {
  const records = new Map([
    [
      walletKey,
      JSON.stringify({
        version: 1,
        destination: "china",
        inventory: {
          version: 1,
          journey: "beijing",
          openingFen: 0,
          fen: 800,
          lines: [],
          applied: ["life-wage-test"],
          wallet: [{ id: "life-wage-test", deltaFen: 800, afterFen: 800 }],
        },
      }),
    ],
  ]);
  const writes: string[] = [];
  const taken: string[] = [];
  const locks = {
    request(name: string, callback: (lock: Lock | null) => unknown) {
      taken.push(name);
      return Promise.resolve(callback(null));
    },
  } as Pick<LockManager, "request">;
  const storage = {
    getItem: (key: string) => records.get(key) ?? null,
    setItem: (key: string, value: string) => {
      writes.push(key);
      records.set(key, value);
    },
  };
  return { records, writes, taken, locks, storage };
}

test("the lodging adapter locks clock before wallet; repeat does not charge and rest writes only clock", async () => {
  const f = setup();
  const draft = inspectLifeStay(hotel, "booking", f.storage);
  assert.ok(draft.offer);
  assert.deepEqual(f.writes, []);
  assert.deepEqual(
    await submitLifeStay(hotel, "booking", draft.offer, f.storage, f.locks),
    { state: "active", checkoutDay: 2 },
  );
  assert.deepEqual(f.taken, [clockKey, walletKey]);
  assert.deepEqual(
    await submitLifeStay(hotel, "booking", draft.offer, f.storage, f.locks),
    { state: "active", checkoutDay: 2 },
  );
  assert.deepEqual(f.writes, [walletKey]);
  assert.deepEqual(
    await submitLifeStay(room, "rest", undefined, f.storage, f.locks),
    { state: "completed", day: 2 },
  );
  assert.deepEqual(f.writes, [walletKey, clockKey]);
  assert.deepEqual(
    await submitLifeStay(room, "rest", undefined, f.storage, f.locks),
    { state: "active", checkoutDay: 2 },
  );
  assert.deepEqual(f.writes, [walletKey, clockKey]);
});

test("a quote from before midnight is not charged after another tab changes the Life date", async () => {
  const f = setup();
  const draft = inspectLifeStay(hotel, "booking", f.storage);
  assert.ok(draft.offer);
  f.records.set(
    clockKey,
    JSON.stringify({
      version: 1,
      destination: "china",
      clock: createLifeClock(1440),
    }),
  );
  assert.deepEqual(
    await submitLifeStay(hotel, "booking", draft.offer, f.storage, f.locks),
    { state: "stale" },
  );
  assert.deepEqual(f.writes, []);
});

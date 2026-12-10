import assert from "node:assert/strict";
import test from "node:test";
import {
  acknowledgeHotelNote,
  findHotelNote,
  hotelNoteKey,
} from "../apps/web/src/life-hotel-note.ts";

const scope = { destination: "china", world: "hotel" } as const;
const clockKey = "lingotrip:life:clock:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
function fixture(day: number) {
  const receipt = "life-wage-hotel-wang-training-d3-s840";
  const data = new Map([
    [
      clockKey,
      JSON.stringify({
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: (day - 1) * 1440 },
      }),
    ],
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
          applied: [receipt],
          lines: [],
          wallet: [{ id: receipt, deltaFen: 800, afterFen: 800 }],
        },
      }),
    ],
  ]);
  const writes: string[] = [];
  return {
    data,
    writes,
    storage: {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => {
        writes.push(k);
        data.set(k, v);
      },
    },
  };
}
const lock = {
  request: async (name: string, work: () => unknown) => {
    assert.equal(name, hotelNoteKey);
    return work();
  },
} as Pick<LockManager, "request">;

test("only a later game day after a paid practice qualifies at the Beijing hotel", () => {
  const { storage, data, writes } = fixture(5);
  assert.equal(findHotelNote(scope, fixture(3).storage), undefined);
  assert.equal(findHotelNote(scope, storage)?.id, "service-hot-water");
  assert.equal(
    findHotelNote({ ...scope, destination: "uk" }, storage),
    undefined,
  );
  assert.equal(
    findHotelNote({ ...scope, world: "hotel-guest-room" }, storage),
    undefined,
  );
  data.delete(walletKey);
  assert.equal(findHotelNote(scope, storage), undefined);
  assert.deepEqual(writes, []);
});

test("acknowledgement writes only one event record and no reward", async () => {
  const { storage, writes } = fixture(4);
  assert.equal(await acknowledgeHotelNote(scope, storage, undefined), false);
  assert.equal(await acknowledgeHotelNote(scope, storage, lock), true);
  assert.equal(await acknowledgeHotelNote(scope, storage, lock), true);
  assert.equal(findHotelNote(scope, storage), undefined);
  assert.deepEqual(writes, [hotelNoteKey]);
});

test("invalid or unavailable storage fails closed without replacing a record", async () => {
  const { storage, data, writes } = fixture(4);
  data.set(hotelNoteKey, '{"version":2,"read":true}');
  assert.equal(findHotelNote(scope, storage), undefined);
  assert.equal(await acknowledgeHotelNote(scope, storage, lock), false);
  assert.deepEqual(writes, []);
  const denied = {
    ...storage,
    getItem: () => {
      throw new Error("unavailable");
    },
  };
  assert.equal(findHotelNote(scope, denied), undefined);
  assert.equal(await acknowledgeHotelNote(scope, denied, lock), false);
});

import assert from "node:assert/strict";
import test from "node:test";
import {
  acknowledgeHotelNote,
  findHotelNote,
  hotelNoteKey,
  readHotelNote,
} from "../apps/web/src/life-hotel-note.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import { postLifeWalletEntry } from "../packages/core/life-wallet.ts";

const hotel = { destination: "china", world: "hotel" } as const;
const clockKey = "lingotrip:life:clock:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const readMarker = JSON.stringify({ version: 1, read: true });

function fixture() {
  const raw = new Map<string, string>();
  const writes: string[] = [];
  const requested: string[] = [];
  const storage = {
    getItem: (key: string) => raw.get(key) ?? null,
    setItem(key: string, value: string) {
      writes.push(key);
      raw.set(key, value);
    },
  };
  const locks = {
    async request<T>(key: string, callback: (lock: Lock) => T) {
      requested.push(key);
      return callback({ name: key, mode: "exclusive" });
    },
  } as Pick<LockManager, "request">;
  function time(day: number) {
    raw.set(
      clockKey,
      JSON.stringify({
        version: 1,
        destination: "china",
        clock: createLifeClock((day - 1) * 1440 + 15 * 60),
      }),
    );
  }
  function train(
    key = walletKey,
    amountFen = 800,
    shiftId = "hotel-wang-training-d3-s840",
  ) {
    const empty: InventoryState = {
      version: 1,
      journey: "beijing",
      openingFen: 0,
      fen: 0,
      wallet: [],
      applied: [],
      lines: [],
    };
    const posted = postLifeWalletEntry("china", empty, {
      kind: "wage",
      shiftId,
      amountFen,
    });
    assert(posted.ok);
    raw.set(
      key,
      JSON.stringify({
        version: 1,
        destination: "china",
        inventory: posted.state,
      }),
    );
  }
  time(4);
  train();
  return { raw, writes, requested, storage, locks, time, train };
}

test("hotel and phone see the same real next-day note, with read-only inspection and one shared acknowledgment", async () => {
  const f = fixture();
  const initial = readHotelNote(hotel, f.storage);
  assert.equal(initial.state, "unread");
  assert.equal(initial.phrase.id, "service-hot-water");
  assert.deepEqual(initial.phrase, findHotelNote(hotel, f.storage));
  assert.deepEqual(f.writes, []);
  const before = [f.storage.getItem(clockKey), f.storage.getItem(walletKey)];
  assert(await acknowledgeHotelNote(hotel, f.storage, f.locks));
  assert(await acknowledgeHotelNote(hotel, f.storage, f.locks));
  assert.equal(findHotelNote(hotel, f.storage), undefined);
  assert.deepEqual(readHotelNote(hotel, f.storage), {
    state: "read",
    phrase: initial.phrase,
  });
  assert.deepEqual(f.writes, [hotelNoteKey]);
  assert.deepEqual(f.requested, [hotelNoteKey, hotelNoteKey]);
  assert.equal(f.storage.getItem(hotelNoteKey), readMarker);
  assert.deepEqual(
    [f.storage.getItem(clockKey), f.storage.getItem(walletKey)],
    before,
  );
});

test("the note requires Beijing hotel scope and a real, prior-day canonical wallet receipt", () => {
  const f = fixture();
  const hidden = { state: "unavailable" };
  assert.deepEqual(
    readHotelNote({ ...hotel, world: "market" }, f.storage),
    hidden,
  );
  assert.deepEqual(
    readHotelNote({ ...hotel, destination: "uk" }, f.storage),
    hidden,
  );
  f.time(3);
  assert.deepEqual(readHotelNote(hotel, f.storage), hidden);
  f.time(4);
  f.train(walletKey, 801);
  assert.deepEqual(readHotelNote(hotel, f.storage), hidden);
  f.train(walletKey, 800, "hotel-wang-training-d3-s841");
  assert.deepEqual(readHotelNote(hotel, f.storage), hidden);
  f.raw.delete(walletKey);
  f.train(travelKey);
  assert.deepEqual(readHotelNote(hotel, f.storage), hidden);
  assert.deepEqual(f.writes, []);
});

test("a historical read marker without current proof cannot show a message or reopen the old interaction", async () => {
  const f = fixture();
  f.raw.set(hotelNoteKey, readMarker);
  f.time(3);
  assert.deepEqual(readHotelNote(hotel, f.storage), { state: "unavailable" });
  f.time(4);
  f.raw.delete(walletKey);
  assert.deepEqual(readHotelNote(hotel, f.storage), { state: "unavailable" });
  assert.equal(findHotelNote(hotel, f.storage), undefined);
  // Preserve legacy safe/idempotent acknowledgment even if proof has since disappeared.
  assert(await acknowledgeHotelNote(hotel, f.storage, f.locks));
  assert.deepEqual(f.writes, []);
});

test("invalid markers and unavailable storage fail closed; a missing lock never writes", async () => {
  const f = fixture();
  assert.equal(await acknowledgeHotelNote(hotel, f.storage, undefined), false);
  for (const raw of ["broken", '{"version":1,"read":false}', "{}"]) {
    f.raw.set(hotelNoteKey, raw);
    assert.deepEqual(readHotelNote(hotel, f.storage), { state: "unavailable" });
    assert.equal(await acknowledgeHotelNote(hotel, f.storage, f.locks), false);
    assert.equal(f.storage.getItem(hotelNoteKey), raw);
  }
  const blocked = {
    getItem() {
      throw new Error("blocked");
    },
    setItem: f.storage.setItem,
  };
  assert.deepEqual(readHotelNote(hotel, blocked), { state: "unavailable" });
  assert.equal(await acknowledgeHotelNote(hotel, blocked, f.locks), false);
  assert.deepEqual(f.writes, []);
});

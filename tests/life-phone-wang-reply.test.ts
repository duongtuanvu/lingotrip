import assert from "node:assert/strict";
import test from "node:test";
import {
  lifePhoneWangReplyKey,
  readLifePhoneWangReply,
  sendLifePhoneWangReply,
} from "../apps/web/src/life-phone-wang-reply.ts";
import { hotelNoteKey } from "../apps/web/src/life-hotel-note.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import { postLifeWalletEntry } from "../packages/core/life-wallet.ts";

const hotel = { destination: "china", world: "hotel" } as const;
const clockKey = "lingotrip:life:clock:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const hotelMarker = '{"version":1,"read":true}';
const yes = () => true;

function fixture() {
  const data = new Map<string, string>([
    [
      clockKey,
      JSON.stringify({
        version: 1,
        destination: "china",
        clock: createLifeClock(5 * 1440 + 15 * 60),
      }),
    ],
    [hotelNoteKey, hotelMarker],
  ]);
  const writes: string[] = [];
  const tails = new Map<string, Promise<unknown>>();
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem(key: string, value: string) {
      writes.push(key);
      data.set(key, value);
    },
  };
  const locks = {
    request<T>(key: string, callback: (lock: Lock) => T) {
      const result = (tails.get(key) ?? Promise.resolve()).then(() =>
        callback({ name: key, mode: "exclusive" }),
      );
      tails.set(
        key,
        result.catch(() => undefined),
      );
      return result;
    },
  } as Pick<LockManager, "request">;
  function train(day: number) {
    const empty: InventoryState = {
      version: 1,
      journey: "beijing",
      openingFen: 0,
      fen: 0,
      wallet: [],
      lines: [],
      applied: [],
    };
    const result = postLifeWalletEntry("china", empty, {
      kind: "wage",
      shiftId: `hotel-wang-training-d${day}-s840`,
      amountFen: 800,
    });
    assert(result.ok);
    data.set(
      walletKey,
      JSON.stringify({
        version: 1,
        destination: "china",
        inventory: result.state,
      }),
    );
  }
  train(3);
  return { data, writes, storage, locks, train };
}

test("opening the read message never writes; simultaneous explicit sends store one reply", async () => {
  const f = fixture();
  const before = [...f.data];
  assert.deepEqual(readLifePhoneWangReply(hotel, f.storage), {
    state: "available",
  });
  assert.deepEqual([...f.data], before);
  const results = await Promise.all([
    sendLifePhoneWangReply(hotel, f.storage, f.locks, yes),
    sendLifePhoneWangReply(hotel, f.storage, f.locks, yes),
  ]);
  assert.deepEqual(results, [{ state: "sent" }, { state: "sent" }]);
  assert.deepEqual(f.writes, [lifePhoneWangReplyKey]);
  assert.deepEqual(readLifePhoneWangReply(hotel, f.storage), { state: "sent" });
  assert.deepEqual(
    [...f.data].filter(([key]) => key !== lifePhoneWangReplyKey),
    before,
  );
});

test("wrong scope, unread messages, lost proof, and corrupted records never send", async () => {
  const f = fixture();
  const unavailable = { state: "unavailable" };
  assert.deepEqual(
    await sendLifePhoneWangReply(
      { ...hotel, destination: "uk" },
      f.storage,
      f.locks,
      yes,
    ),
    unavailable,
  );
  f.data.delete(hotelNoteKey);
  assert.deepEqual(
    await sendLifePhoneWangReply(hotel, f.storage, f.locks, yes),
    unavailable,
  );
  f.data.set(hotelNoteKey, hotelMarker);
  f.data.set(lifePhoneWangReplyKey, '{"version":2}');
  assert.deepEqual(readLifePhoneWangReply(hotel, f.storage), unavailable);
  assert.deepEqual(
    await sendLifePhoneWangReply(hotel, f.storage, f.locks, yes),
    unavailable,
  );
  f.data.delete(lifePhoneWangReplyKey);
  f.data.delete(walletKey);
  assert.deepEqual(
    await sendLifePhoneWangReply(hotel, f.storage, f.locks, yes),
    unavailable,
  );
  assert.deepEqual(f.writes, []);
});

test("a queued send rejects a closed phone or a different valid proof", async () => {
  const f = fixture();
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const held = f.locks.request(lifePhoneWangReplyKey, () => gate);
  let current = true;
  const closed = sendLifePhoneWangReply(
    hotel,
    f.storage,
    f.locks,
    () => current,
  );
  current = false;
  release();
  await held;
  assert.deepEqual(await closed, { state: "unavailable" });

  const stale = sendLifePhoneWangReply(hotel, f.storage, f.locks, yes);
  f.train(4);
  assert.deepEqual(await stale, { state: "unavailable" });
  assert.deepEqual(f.writes, []);
  assert.deepEqual(
    await sendLifePhoneWangReply(hotel, f.storage, f.locks, yes),
    { state: "sent" },
  );
  f.train(3);
  assert.deepEqual(readLifePhoneWangReply(hotel, f.storage), {
    state: "unavailable",
  });
  assert.deepEqual(f.writes, [lifePhoneWangReplyKey]);
});

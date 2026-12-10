import assert from "node:assert/strict";
import test from "node:test";
import { hotelNoteKey } from "../apps/web/src/life-hotel-note.ts";
import {
  readLifePhoneStudyNote,
  writeLifePhoneStudyNote,
  lifePhoneStudyNoteKey,
} from "../apps/web/src/life-phone-study-note.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import { postLifeWalletEntry } from "../packages/core/life-wallet.ts";
const scope = {
  mode: "life",
  destination: "china",
  world: "beihai",
  preview: true,
} as const;
const clockKey = "lingotrip:life:clock:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const readMarker = JSON.stringify({ version: 1, read: true });
const note = (
  expectedRevision: number,
  text = " Hỏi xin nước nóng. ",
  remindTomorrow = true,
) => ({ type: "save" as const, expectedRevision, text, remindTomorrow });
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
  const pending = new Map<string, Promise<unknown>>();
  const locks = {
    async request<T>(key: string, callback: (lock: Lock) => T) {
      requested.push(key);
      const next = (pending.get(key) ?? Promise.resolve()).then(() =>
        callback({ name: key, mode: "exclusive" }),
      );
      pending.set(
        key,
        next.catch(() => undefined),
      );
      return next;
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

test("only read Wang practice proof and valid China Life scope make this note available", async () => {
  const { raw, storage, locks, time, writes } = fixture();
  const off = { state: "unavailable" };
  assert.deepEqual(readLifePhoneStudyNote(scope, storage), off);
  assert.deepEqual(
    await writeLifePhoneStudyNote(scope, note(0), storage, locks),
    off,
  );
  raw.set(hotelNoteKey, readMarker);
  time(3);
  assert.deepEqual(readLifePhoneStudyNote(scope, storage), off);
  time(4);
  for (const wrong of [
    undefined,
    { ...scope, mode: "travel" },
    { ...scope, preview: false },
    { ...scope, destination: "uk" },
    { ...scope, world: "oops" },
  ]) {
    assert.deepEqual(readLifePhoneStudyNote(wrong, storage), off);
  }
  assert.deepEqual(readLifePhoneStudyNote(scope, storage), {
    state: "empty",
    revision: 0,
  });
  assert.deepEqual(writes, []);
});

test("save and edit one trimmed note, optional canonical next-day reminder, no wallet or clock write", async () => {
  const { raw, storage, locks, time, writes, requested } = fixture();
  raw.set(hotelNoteKey, readMarker);
  const clock = raw.get(clockKey),
    wallet = raw.get(walletKey);
  assert.deepEqual(
    await writeLifePhoneStudyNote(scope, note(0), storage, locks),
    {
      state: "saved",
      revision: 1,
      note: { text: "Hỏi xin nước nóng.", reminderDay: 5 },
      due: false,
    },
  );
  assert.deepEqual(requested, [clockKey, lifePhoneStudyNoteKey]);
  assert.equal(raw.get(clockKey), clock);
  assert.equal(raw.get(walletKey), wallet);
  time(5);
  assert.deepEqual(readLifePhoneStudyNote(scope, storage), {
    state: "saved",
    revision: 1,
    note: { text: "Hỏi xin nước nóng.", reminderDay: 5 },
    due: true,
  });
  assert.deepEqual(
    await writeLifePhoneStudyNote(
      scope,
      note(1, "Đã ôn lại.", false),
      storage,
      locks,
    ),
    { state: "saved", revision: 2, note: { text: "Đã ôn lại." }, due: false },
  );
  assert.deepEqual(writes, [lifePhoneStudyNoteKey, lifePhoneStudyNoteKey]);
});

test("competing edits and stale post-removal forms cannot overwrite the single note", async () => {
  const { raw, storage, locks, writes } = fixture();
  raw.set(hotelNoteKey, readMarker);
  const [first, second] = await Promise.all([
    writeLifePhoneStudyNote(scope, note(0), storage, locks),
    writeLifePhoneStudyNote(scope, note(0, "late"), storage, locks),
  ]);
  assert.equal(first.state, "saved");
  assert.deepEqual(second, { state: "changed" });
  assert.deepEqual(
    await writeLifePhoneStudyNote(
      scope,
      { type: "remove", expectedRevision: 1 },
      storage,
      locks,
    ),
    { state: "empty", revision: 2 },
  );
  assert.deepEqual(
    await writeLifePhoneStudyNote(scope, note(0), storage, locks),
    { state: "changed" },
  );
  assert.deepEqual(
    await writeLifePhoneStudyNote(
      scope,
      { type: "remove", expectedRevision: 2 },
      storage,
      locks,
    ),
    { state: "invalid" },
  );
  assert.deepEqual(readLifePhoneStudyNote(scope, storage), {
    state: "empty",
    revision: 2,
  });
  assert.equal(writes.length, 2);
});

test("emojis count as one Unicode code point, and invalid/corrupt data fails closed", async () => {
  const { raw, storage, locks, writes } = fixture();
  raw.set(hotelNoteKey, readMarker);
  for (const t of [
    "  ",
    String.fromCharCode(0),
    "🥤".repeat(281),
    String.fromCharCode(0xd800),
  ]) {
    assert.deepEqual(
      await writeLifePhoneStudyNote(scope, note(0, t), storage, locks),
      { state: "invalid" },
    );
  }
  assert.deepEqual(await writeLifePhoneStudyNote(scope, note(0), storage), {
    state: "unavailable",
  });
  assert.equal(
    (
      await writeLifePhoneStudyNote(
        scope,
        note(0, "🥤".repeat(280), false),
        storage,
        locks,
      )
    ).state,
    "saved",
  );
  raw.set(lifePhoneStudyNoteKey, "{");
  assert.deepEqual(readLifePhoneStudyNote(scope, storage), {
    state: "unavailable",
  });
  assert.deepEqual(
    await writeLifePhoneStudyNote(scope, note(1), storage, locks),
    { state: "unavailable" },
  );
  assert.equal(raw.get(lifePhoneStudyNoteKey), "{");
  assert.equal(writes.length, 1);
});

test("editing text can keep a due reminder; replacement and clearing are explicit", async () => {
  const { raw, storage, locks, time, writes } = fixture();
  raw.set(hotelNoteKey, readMarker);
  await writeLifePhoneStudyNote(scope, note(0), storage, locks);
  time(5);
  const saved = await writeLifePhoneStudyNote(
    scope,
    { ...note(1, "Ghi thêm cách đọc.", false), keepReminder: true },
    storage,
    locks,
  );
  assert.deepEqual(saved, {
    state: "saved",
    revision: 2,
    note: { text: "Ghi thêm cách đọc.", reminderDay: 5 },
    due: true,
  });
  assert.deepEqual(
    await writeLifePhoneStudyNote(
      scope,
      { ...note(2), keepReminder: true },
      storage,
      locks,
    ),
    { state: "invalid" },
  );
  assert.equal(writes.length, 2);
  const replaced = await writeLifePhoneStudyNote(
    scope,
    note(2, "Nhắc lại.", true),
    storage,
    locks,
  );
  assert.ok(replaced.state === "saved");
  assert.equal(replaced.note.reminderDay, 6);
  assert.equal(replaced.due, false);
  const cleared = await writeLifePhoneStudyNote(
    scope,
    { ...note(3, "Không cần nhắc lại.", false), keepReminder: false },
    storage,
    locks,
  );
  assert.ok(cleared.state === "saved");
  assert.equal(cleared.note.reminderDay, undefined);
});

test("a closed panel cannot commit before or after waiting for the locks", async () => {
  const { raw, storage, locks, requested, writes } = fixture();
  raw.set(hotelNoteKey, readMarker);
  assert.deepEqual(
    await writeLifePhoneStudyNote(scope, note(0), storage, locks, () => false),
    { state: "unavailable" },
  );
  assert.deepEqual(requested, []);
  let checks = 0;
  assert.deepEqual(
    await writeLifePhoneStudyNote(
      scope,
      note(0),
      storage,
      locks,
      () => ++checks === 1,
    ),
    { state: "unavailable" },
  );
  assert.deepEqual(requested, [clockKey, lifePhoneStudyNoteKey]);
  assert.deepEqual(writes, []);
  assert.deepEqual(readLifePhoneStudyNote(scope, storage), {
    state: "empty",
    revision: 0,
  });
});

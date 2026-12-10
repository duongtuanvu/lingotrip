import assert from "node:assert/strict";
import test from "node:test";
import {
  officeConflictSlots,
  officeConflictTargets as targets,
  type OfficeConflictAction,
  type OfficeConflictProgress,
} from "../packages/core/life-office-conflict.ts";
import {
  officeConflictKey,
  readOfficeConflict,
  writeOfficeConflict,
} from "../apps/web/src/life-office-conflict-storage.ts";
import { officeShiftStorageKey } from "../apps/web/src/life-office-shift-storage.ts";

const scope = {
  mode: "life",
  destination: "china",
  role: "office",
  world: targets.world,
} as const;
const receive = { at: targets.coworker, type: "receive" } as const;
const readBoard = { at: targets.board, type: "read-board" } as const;
const initial = { stage: "available" } as const;
const encode = (progress: unknown, version = 1) =>
  JSON.stringify({ version, progress });
const completedH14 = JSON.stringify({ version: 1, stage: "completed" });
const baseline: [string, string][] = [
  [officeShiftStorageKey, completedH14],
  ["lingotrip:life:clock:v1:china", "clock"],
  ["lingotrip:life:wallet:v1:china", "wallet"],
  ["travel", "travel"],
];

function fixture(data = new Map(baseline)) {
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
  const lanes = new Map<string, Promise<unknown>>();
  const order: string[] = [];
  const locks = {
    request(key: string, run: () => unknown) {
      order.push(key);
      const call = (lanes.get(key) ?? Promise.resolve()).then(run);
      lanes.set(
        key,
        call.catch(() => undefined),
      );
      return call;
    },
  } as unknown as Pick<LockManager, "request">;
  return {
    data,
    storage,
    locks,
    order,
    write: (expected: OfficeConflictProgress, action: OfficeConflictAction) =>
      writeOfficeConflict(scope, expected, action, storage, locks),
    read: () => readOfficeConflict(scope, storage),
  };
}

test("H20 gates all reads and writes on genuine completed H14, and does not overwrite future/corrupt saves", async () => {
  const f = fixture(new Map());
  f.data.set(
    officeConflictKey,
    encode({ stage: "completed", branch: "change-room" }),
  );
  assert.equal(f.read().state, "locked");
  assert.equal((await f.write(initial, receive)).state, "locked");
  f.data.set(officeShiftStorageKey, '{"version":2,"stage":"completed"}');
  assert.equal(f.read().state, "invalid");
  f.data.set(officeShiftStorageKey, completedH14);
  for (const bad of [
    "{",
    "null",
    encode({ stage: "available" }),
    encode({ stage: "selected" }),
    encode({ stage: "board-read", branch: "change-time" }),
    encode({ stage: "completed", branch: "change-time" }, 2),
  ]) {
    f.data.set(officeConflictKey, bad);
    assert.equal(f.read().state, "invalid");
    assert.equal((await f.write(initial, receive)).state, "invalid");
    assert.equal(f.data.get(officeConflictKey), bad);
  }
  assert.equal(
    readOfficeConflict({ ...scope, role: "student" }, f.storage).state,
    "locked",
  );
  assert.equal(
    (await writeOfficeConflict(scope, initial, receive, f.storage, undefined))
      .state,
    "unavailable",
  );
});

test("both bookings survive reload and require the corresponding distinct Mandarin report", async () => {
  for (const branch of ["change-room", "change-time"] as const) {
    const f = fixture();
    assert.equal((await f.write(initial, receive)).state, "saved");
    assert.equal(
      (await f.write({ stage: "requested" }, readBoard)).state,
      "saved",
    );
    const boardRead = { stage: "board-read" } as const;
    assert.equal(
      (
        await f.write(boardRead, {
          at: targets.board,
          type: "select",
          choice: "keep-original",
        })
      ).state,
      "wrong",
    );
    assert.equal(
      (
        await f.write(boardRead, {
          at: targets.board,
          type: "select",
          choice: branch,
        })
      ).state,
      "saved",
    );
    const selected = { stage: "selected", branch } as const;
    const reload = fixture(f.data);
    assert.deepEqual(reload.read(), { state: "ready", progress: selected });
    const other = branch === "change-room" ? "change-time" : "change-room";
    const bad = await reload.write(selected, {
      at: targets.coworker,
      type: "report",
      choice: other,
    });
    assert.equal(bad.state, "wrong");
    assert.deepEqual(reload.read(), { state: "ready", progress: selected });
    assert.equal(
      (
        await reload.write(selected, {
          at: targets.coworker,
          type: "report",
          choice: branch,
        })
      ).state,
      "saved",
    );
    assert.deepEqual(reload.read(), {
      state: "ready",
      progress: { stage: "completed", branch },
    });
    assert.equal(
      (
        await reload.write(selected, {
          at: targets.coworker,
          type: "report",
          choice: branch,
        })
      ).state,
      "changed",
    );
    for (const [key, value] of baseline) assert.equal(f.data.get(key), value);
    assert.equal(f.data.size, baseline.length + 1);
  }
  assert.notEqual(
    officeConflictSlots["change-room"].note,
    officeConflictSlots["change-time"].note,
  );
});

test("same-stage branch mismatch from a second tab does not write and locks nest H14 before H20", async () => {
  const f = fixture();
  const attempts = await Promise.all([
    f.write(initial, receive),
    f.write(initial, receive),
  ]);
  assert.deepEqual(
    attempts.map(({ state }) => state),
    ["saved", "changed"],
  );
  assert.deepEqual(f.order.slice(0, 4), [
    officeShiftStorageKey,
    officeShiftStorageKey,
    officeConflictKey,
    officeConflictKey,
  ]);
  f.data.set(
    officeConflictKey,
    encode({ stage: "selected", branch: "change-time" }),
  );
  assert.equal(
    (
      await f.write(
        { stage: "selected", branch: "change-room" },
        { at: targets.coworker, type: "report", choice: "change-room" },
      )
    ).state,
    "changed",
  );
  assert.equal(
    f.data.get(officeConflictKey),
    encode({ stage: "selected", branch: "change-time" }),
  );
});

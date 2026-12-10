import assert from "node:assert/strict";
import test from "node:test";
import { officeConflictKey } from "../apps/web/src/life-office-conflict-storage.ts";
import { readOfficeJournal } from "../apps/web/src/life-office-journal.ts";
import { officeShiftStorageKey } from "../apps/web/src/life-office-shift-storage.ts";

const scope = { destination: "china", role: "office" } as const;
const raw = (stage: string) => JSON.stringify({ version: 1, stage });
const read = (value: string | null) =>
  readOfficeJournal(scope, {
    getItem(key) {
      if (key === officeConflictKey && value === raw("completed")) return null;
      assert.equal(key, officeShiftStorageKey);
      return value;
    },
  });

test("unrelated roles and destinations do not read the office save", () => {
  const throwOnRead = {
    getItem() {
      throw new Error("unexpected read");
    },
  };
  for (const other of [
    { destination: "uk", role: "office" },
    { destination: "china", role: "factory" },
    { destination: "china", role: "constructor" },
  ])
    assert.deepEqual(readOfficeJournal(other, throwOnRead), {
      state: "hidden",
    });
});

test("a missing save offers the office task without a clock or wallet read", () => {
  assert.deepEqual(read(null), {
    title: "Dời lịch họp và đặt phòng",
    state: "available",
    detail: "Bạn chưa nhận yêu cầu dời cuộc họp.",
    next: "Gặp Lý Mai tại Văn phòng Đông Thành để nhận yêu cầu.",
  });
});

test("the journal distinguishes opening the board, choosing a slot and reporting a booked slot", () => {
  for (const [stage, next] of [
    [
      "requested",
      "Đến Bảng lịch phòng họp để xem phòng nào còn trống lúc 16:00.",
    ],
    ["board-read", "Chọn một phòng họp còn trống lúc 16:00 trên bảng lịch."],
    ["booked", "Quay lại gặp Lý Mai để báo giờ họp mới và số phòng."],
  ]) {
    const view = read(raw(stage));
    assert.equal(view.state, "in-progress");
    assert("next" in view);
    assert.equal(view.next, next);
    assert(!("day" in view));
  }
});

test("completed journal does not derive a made-up date from current clock or suggest more actions", () => {
  const view = read(raw("completed"));
  assert.deepEqual(view, {
    title: "Dời lịch họp và đặt phòng",
    state: "completed",
    detail:
      "Bạn đã báo cho Lý Mai rằng cuộc họp sẽ diễn ra lúc 16:00 tại phòng họp 302.",
  });
});

test("bad versions, unknown stages and unavailable storage cannot be treated as unsaved progress", () => {
  for (const value of [
    "{",
    "null",
    raw("constructor"),
    raw("available"),
    '{"version":2,"stage":"completed"}',
  ])
    assert.equal(read(value).state, "unavailable");
  assert.equal(
    readOfficeJournal(scope, {
      getItem() {
        throw new Error("blocked");
      },
    }).state,
    "unavailable",
  );
});

test("follow-up journal reports the actual confirmed branch without inferring when it happened", () => {
  for (const [branch, slot] of [
    ["change-time", "16:30 tại phòng họp 302"],
    ["change-room", "16:00 tại phòng họp 204"],
  ]) {
    const result = readOfficeJournal(scope, {
      getItem(key) {
        if (key === officeShiftStorageKey) return raw("completed");
        assert.equal(key, officeConflictKey);
        return JSON.stringify({
          version: 1,
          progress: { stage: "completed", branch },
        });
      },
    });
    assert.equal(result.state, "completed");
    assert("detail" in result);
    assert.match(result.detail, new RegExp(slot));
    assert(!("day" in result));
  }
});

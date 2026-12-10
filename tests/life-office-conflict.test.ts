import assert from "node:assert/strict";
import test from "node:test";
import {
  initialOfficeConflict,
  nextOfficeConflict,
  officeConflictSlots,
  officeConflictTargets as targets,
  parseOfficeConflict,
  type OfficeConflictAction,
  type OfficeConflictProgress,
} from "../packages/core/life-office-conflict.ts";
const scope = {
  mode: "life",
  destination: "china",
  world: targets.world,
  role: "office",
};
const receive: OfficeConflictAction = { at: targets.coworker, type: "receive" };
const read: OfficeConflictAction = { at: targets.board, type: "read-board" };
function save(p: OfficeConflictProgress, a: OfficeConflictAction) {
  const out = nextOfficeConflict(scope, true, p, a);
  if (out.state !== "saved") assert.fail(JSON.stringify(out));
  return out.value;
}
test("H20 requires H14 and a matching China Life office; the board cannot be skipped", () => {
  assert.equal(
    nextOfficeConflict(scope, false, initialOfficeConflict, receive).state,
    "unavailable",
  );
  for (const invalid of [
    { mode: "travel" },
    { destination: "uk" },
    { role: "factory" },
    { world: "dongcheng" },
  ])
    assert.equal(
      nextOfficeConflict(
        { ...scope, ...invalid },
        true,
        initialOfficeConflict,
        receive,
      ).state,
      "unavailable",
    );
  assert.equal(
    nextOfficeConflict(scope, true, initialOfficeConflict, read).state,
    "changed",
  );
  const requested = save(initialOfficeConflict, receive);
  assert.equal(
    nextOfficeConflict(scope, true, requested, {
      at: targets.board,
      type: "select",
      choice: "change-room",
    }).state,
    "changed",
  );
});
test("occupied slot can be corrected; each available option has its own saved outcome", () => {
  const board = save(save(initialOfficeConflict, receive), read);
  assert.equal(
    nextOfficeConflict(scope, true, board, {
      at: targets.board,
      type: "select",
      choice: "keep-original",
    }).state,
    "wrong",
  );
  for (const branch of ["change-room", "change-time"] as const) {
    const selected = save(board, {
      at: targets.board,
      type: "select",
      choice: branch,
    });
    assert.deepEqual(
      parseOfficeConflict(JSON.parse(JSON.stringify(selected))),
      selected,
    );
    const wrong = branch === "change-room" ? "change-time" : "change-room";
    assert.equal(
      nextOfficeConflict(scope, true, selected, {
        at: targets.coworker,
        type: "report",
        choice: wrong,
      }).state,
      "wrong",
    );
    const report = {
      at: targets.coworker,
      type: "report",
      choice: branch,
    } as const;
    const done = save(selected, report);
    assert.deepEqual(done, { stage: "completed", branch });
    assert.deepEqual(
      parseOfficeConflict(JSON.parse(JSON.stringify(done))),
      done,
    );
    assert.equal(
      nextOfficeConflict(scope, true, done, report).state,
      "changed",
    );
  }
  assert.deepEqual(
    [
      officeConflictSlots["change-room"].room,
      officeConflictSlots["change-room"].time,
    ],
    ["204", "16:00"],
  );
  assert.deepEqual(
    [
      officeConflictSlots["change-time"].room,
      officeConflictSlots["change-time"].time,
    ],
    ["302", "16:30"],
  );
});
test("malformed saves cannot mark a booking or report complete", () => {
  for (const record of [
    null,
    { stage: "completed" },
    { stage: "selected", branch: "keep-original" },
    { stage: "board-read", branch: "change-room" },
    { stage: "done", branch: "change-time" },
  ])
    assert.equal(parseOfficeConflict(record), undefined);
});

import assert from "node:assert/strict";
import test from "node:test";
import {
  decodeStudentClassroom,
  nextStudentClassroomStage,
  studentClassroomNotice,
  studentClassroomTargets as targets,
  type StudentClassroomAction,
  type StudentClassroomScope,
  type StudentClassroomStage,
} from "../packages/core/life-student-classroom.ts";
import {
  readStudentClassroom,
  studentClassroomKey,
  writeStudentClassroom,
} from "../apps/web/src/life-student-classroom-storage.ts";
import { studentOrientationKey } from "../apps/web/src/life-student-orientation-storage.ts";

const scope = {
  destination: "china",
  mode: "life",
  world: targets.world,
  role: "student",
} as const;
const receive = { at: targets.guide, type: "receive" } as const;
const inspect = { at: targets.notice, type: "read-notice" } as const;
const choose = {
  at: targets.notice,
  type: "choose",
  choice: "updated",
} as const;
const report = {
  at: targets.guide,
  type: "report",
  choice: "updated",
} as const;
const defer = { at: targets.guide, type: "defer" } as const;
const next = (stage: StudentClassroomStage, action: StudentClassroomAction) =>
  nextStudentClassroomStage(scope, true, stage, action);
const saved = (stage: string) => JSON.stringify({ version: 1, stage });

test("only a Life student on the courtyard after orientation can receive the follow-up", () => {
  assert.deepEqual(
    nextStudentClassroomStage(scope, false, "available", receive),
    { state: "locked" },
  );
  for (const other of [
    { destination: "uk" },
    { mode: "travel" },
    { world: "hotel" },
    { role: "office" },
  ] as const) {
    assert.deepEqual(
      nextStudentClassroomStage(
        { ...scope, ...other } satisfies StudentClassroomScope,
        true,
        "available",
        receive,
      ),
      { state: "locked" },
    );
  }
});

test("physical actions cannot bypass the notice, confirm early or claim completion again", () => {
  assert.deepEqual(next("available", receive), {
    state: "saved",
    stage: "requested",
  });
  assert.deepEqual(next("requested", inspect), {
    state: "saved",
    stage: "notice-read",
  });
  assert.deepEqual(next("notice-read", choose), {
    state: "saved",
    stage: "location-selected",
  });
  assert.deepEqual(next("location-selected", report), {
    state: "saved",
    stage: "completed",
  });
  assert.deepEqual(next("available", inspect), { state: "changed" });
  assert.deepEqual(next("requested", choose), { state: "changed" });
  assert.deepEqual(next("notice-read", report), { state: "changed" });
  assert.deepEqual(next("completed", report), { state: "changed" });
  assert.deepEqual(
    next("requested", {
      ...inspect,
      at: targets.guide,
    } as unknown as StudentClassroomAction),
    { state: "changed" },
  );
});

test("wrong group, old room and safe defer are distinct non-progress outcomes", () => {
  const group = next("notice-read", { ...choose, choice: "group-one" });
  assert(group.state === "wrong" && group.feedback.includes("nhóm 1"));
  const old = next("location-selected", { ...report, choice: "old-room" });
  assert(
    old.state === "wrong" &&
      old.feedback.includes("201") &&
      old.feedback.includes("305"),
  );
  assert.equal(next("available", defer).state, "deferred");
  assert.equal(next("location-selected", defer).state, "deferred");
  assert.equal(next("completed", defer).state, "changed");
  assert.equal(
    next("notice-read", {
      ...choose,
      choice: "constructor",
    } as unknown as StudentClassroomAction).state,
    "changed",
  );
  assert.match(studentClassroomNotice.vi, /Nhóm 1.*201.*Nhóm 2.*201.*305/);
});

function setup(entries: [string, string][] = []) {
  const data = new Map(entries);
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
  const lanes = new Map<string, Promise<unknown>>();
  const lockOrder: string[] = [];
  const locks = {
    request(key: string, task: () => unknown) {
      lockOrder.push(key);
      const promise = (lanes.get(key) ?? Promise.resolve()).then(task);
      lanes.set(
        key,
        promise.catch(() => undefined),
      );
      return promise;
    },
  } as unknown as Pick<LockManager, "request">;
  const write = (
    stage: StudentClassroomStage,
    action: StudentClassroomAction,
  ) => writeStudentClassroom(scope, stage, action, storage, locks);
  return { data, storage, locks, lockOrder, write };
}

test("real H13 decoding gates all reads, including copied or corrupted H18 snapshots", async () => {
  const { data, storage, write } = setup([
    [studentClassroomKey, saved("completed")],
  ]);
  assert.deepEqual(readStudentClassroom(scope, storage), { state: "locked" });
  assert.deepEqual(await write("available", receive), { state: "locked" });
  data.set(studentOrientationKey, saved("materials-collected"));
  assert.deepEqual(readStudentClassroom(scope, storage), { state: "locked" });
  data.set(studentOrientationKey, '{"version":2,"stage":"completed"}');
  assert.deepEqual(readStudentClassroom(scope, storage), { state: "invalid" });
  data.set(studentOrientationKey, saved("completed"));
  for (const bad of [
    "{",
    "null",
    saved("available"),
    saved("constructor"),
    '{"version":2,"stage":"completed"}',
  ]) {
    data.set(studentClassroomKey, bad);
    assert.equal(readStudentClassroom(scope, storage).state, "invalid");
    assert.equal((await write("available", receive)).state, "invalid");
    assert.equal(data.get(studentClassroomKey), bad);
  }
  assert.equal(decodeStudentClassroom([]), undefined);
});

test("serialized saves resume progress and prevent stale writes with no other key changes", async () => {
  const orientation = saved("completed");
  const baseline: [string, string][] = [
    [studentOrientationKey, orientation],
    ["lingotrip:life:clock:v1:china", "clock"],
    ["lingotrip:life:wallet:v1:china", "wallet"],
    ["travel-save", "travel"],
  ];
  const { data, storage, lockOrder, write } = setup(baseline);
  assert.equal(
    (
      await writeStudentClassroom(
        scope,
        "available",
        receive,
        storage,
        undefined,
      )
    ).state,
    "unavailable",
  );
  const attempts = await Promise.all([
    write("available", receive),
    write("available", receive),
  ]);
  assert.deepEqual(
    attempts.map(({ state }) => state),
    ["saved", "changed"],
  );
  assert.deepEqual(lockOrder.slice(0, 4), [
    studentOrientationKey,
    studentOrientationKey,
    studentClassroomKey,
    studentClassroomKey,
  ]);
  assert.equal((await write("requested", inspect)).state, "saved");
  assert.equal((await write("notice-read", choose)).state, "saved");
  assert.equal((await write("location-selected", defer)).state, "deferred");
  assert.deepEqual(readStudentClassroom(scope, storage), {
    state: "ready",
    stage: "location-selected",
  });
  assert.equal((await write("location-selected", report)).state, "saved");
  assert.deepEqual(readStudentClassroom(scope, storage), {
    state: "ready",
    stage: "completed",
  });
  assert.equal(data.size, baseline.length + 1);
  for (const [key, value] of baseline) assert.equal(data.get(key), value);
});

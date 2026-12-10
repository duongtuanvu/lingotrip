import assert from "node:assert/strict";
import test from "node:test";
import {
  isOfficeShiftEligible,
  nextOfficeShiftStage,
  officeShiftAvailability,
  officeShiftCompletion,
  officeShiftReports,
  officeShiftRequest,
  officeShiftRooms,
  officeShiftTargets as targets,
  officeShiftTimes,
  parseOfficeShiftStage,
  type OfficeShiftAction,
  type OfficeShiftStage,
} from "../packages/core/life-office-shift.ts";
import {
  lifeOffice,
  lifeOfficeWorld,
} from "../packages/core/life-office-world.ts";

const scope = {
  mode: "life",
  destination: "china",
  role: "office",
  world: lifeOffice.world,
} as const;
const receive = { type: "receive", at: targets.coworker } as const;
const inspect = { type: "read-board", at: targets.board } as const;
const book = {
  at: targets.board,
  type: "book",
  room: "302",
  time: "16:00",
} as const;
const report = {
  type: "report",
  choice: "confirmed",
  at: targets.coworker,
} as const;
const act = (stage: OfficeShiftStage, action: OfficeShiftAction) =>
  nextOfficeShiftStage(scope, stage, action);

test("requires the fictional Beijing Life office role and registered points", () => {
  assert(isOfficeShiftEligible(scope));
  for (const change of [
    { mode: "travel" },
    { destination: "uk" },
    { role: "hospitality" },
    { role: "student" },
    { role: "constructor" },
    { world: lifeOffice.street },
  ]) {
    assert(!isOfficeShiftEligible({ ...scope, ...change }));
    assert.deepEqual(
      nextOfficeShiftStage({ ...scope, ...change }, "available", receive),
      { state: "unavailable" },
    );
  }
  assert.equal(
    lifeOfficeWorld.entities.find(({ id }) => id === targets.coworker)?.kind,
    "npc",
  );
  assert.equal(
    lifeOfficeWorld.entities.find(({ id }) => id === targets.board)?.kind,
    "object",
  );
});

test("progression is ordered, attached to physical points, and only completes once", () => {
  const sequence = [
    ["available", receive, "requested"],
    ["requested", inspect, "board-read"],
    ["board-read", book, "booked"],
    ["booked", report, "completed"],
  ] as const;
  for (const [stage, action, next] of sequence) {
    assert.deepEqual(act(stage, action), { state: "saved", stage: next });
    assert.deepEqual(
      act(stage, {
        ...action,
        at: lifeOffice.exit,
      } as unknown as OfficeShiftAction),
      { state: "changed" },
    );
    assert.deepEqual(act("completed", action), { state: "changed" });
  }
  assert.deepEqual(act("available", inspect), { state: "changed" });
  assert.deepEqual(act("requested", book), { state: "changed" });
  assert.deepEqual(act("board-read", report), { state: "changed" });
});

test("only the unoccupied requested slot succeeds; wrong time and room remain repairable", () => {
  const slots = officeShiftRooms.flatMap(({ id: room }) =>
    officeShiftTimes
      .filter(
        ({ id: time }) =>
          act("board-read", { ...book, room, time }).state === "saved",
      )
      .map(({ id: time }) => [room, time]),
  );
  assert.deepEqual(slots, [["302", "16:00"]]);
  assert.equal(officeShiftAvailability("302", "15:00"), "occupied");
  const wrongTime = act("board-read", { ...book, time: "15:00" });
  assert(wrongTime.state === "wrong" && wrongTime.reason === "time");
  assert.match(wrongTime.feedback, /15:00.*16:00/);
  const occupied = act("board-read", { ...book, room: "201" });
  assert(occupied.state === "wrong" && occupied.reason === "occupied");
  assert.match(occupied.feedback, /phòng họp 201.*16:00/i);
});

test("Mandarin report alternatives distinguish room and hour", () => {
  const wrongTime = act("booked", { ...report, choice: "wrong-time" });
  assert(wrongTime.state === "wrong" && wrongTime.reason === "report-time");
  const wrongRoom = act("booked", { ...report, choice: "wrong-room" });
  assert(wrongRoom.state === "wrong" && wrongRoom.reason === "report-room");
  assert.match(wrongRoom.feedback, /201.*302/);
  assert.deepEqual(act("booked", report), {
    state: "saved",
    stage: "completed",
  });
  assert.match(officeShiftRequest.vi, /từ 15:00 sang 16:00/);
  assert.match(officeShiftCompletion.vi, /16:00 tại phòng họp 302/);
  assert.equal(
    new Set(officeShiftReports.map(({ zh }) => zh)).size,
    officeShiftReports.length,
  );
});

test("malformed restored stages, slots and actions never advance the task", () => {
  for (const value of [
    undefined,
    null,
    [],
    {},
    0,
    "Completed",
    "constructor",
    "book",
  ])
    assert.equal(parseOfficeShiftStage(value), undefined);
  for (const stage of [
    "available",
    "requested",
    "board-read",
    "booked",
    "completed",
  ])
    assert.equal(parseOfficeShiftStage(stage), stage);
  for (const action of [
    { ...book, room: "301" },
    { ...book, time: "four" },
    { ...book, room: "__proto__" },
  ])
    assert.deepEqual(
      act("board-read", action as unknown as OfficeShiftAction),
      { state: "changed" },
    );
  assert.deepEqual(
    act("booked", {
      ...report,
      choice: undefined,
    } as unknown as OfficeShiftAction),
    { state: "changed" },
  );
});

test("safe persistence rejects wrong scope, broken/future payloads and missing Web Locks", async () => {
  const { officeShiftStorageKey, readOfficeShift, writeOfficeShift } =
    await import("../apps/web/src/life-office-shift-storage.ts");
  const data = new Map<string, string>([["wallet", "unchanged"]]);
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
  assert.deepEqual(readOfficeShift(scope, storage), {
    state: "ready",
    stage: "available",
  });
  assert.deepEqual(
    await writeOfficeShift(scope, "available", receive, storage, undefined),
    { state: "unavailable" },
  );
  const locks = {
    request: async (key: string, task: () => unknown) => {
      assert.equal(key, officeShiftStorageKey);
      return task();
    },
  } as unknown as Pick<LockManager, "request">;
  assert.deepEqual(
    await writeOfficeShift(
      { ...scope, role: "student" },
      "available",
      receive,
      storage,
      locks,
    ),
    { state: "locked" },
  );
  for (const original of [
    "{",
    '{"version":2,"stage":"requested"}',
    '{"version":1,"stage":"constructor"}',
    '{"version":1,"stage":"available"}',
  ]) {
    data.set(officeShiftStorageKey, original);
    assert.deepEqual(readOfficeShift(scope, storage), { state: "invalid" });
    assert.deepEqual(
      await writeOfficeShift(scope, "available", receive, storage, locks),
      { state: "invalid" },
    );
    assert.equal(data.get(officeShiftStorageKey), original);
  }
  assert.equal(data.get("wallet"), "unchanged");
});

test("serialized writes reject stale tabs and retain the booked room across reads", async () => {
  const { officeShiftStorageKey, readOfficeShift, writeOfficeShift } =
    await import("../apps/web/src/life-office-shift-storage.ts");
  const data = new Map<string, string>([["travel", "unchanged"]]);
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
  let pending: Promise<unknown> = Promise.resolve();
  const locks = {
    request: (key: string, task: () => unknown) => {
      assert.equal(key, officeShiftStorageKey);
      pending = pending.then(task);
      return pending;
    },
  } as unknown as Pick<LockManager, "request">;
  const write = (stage: OfficeShiftStage, action: OfficeShiftAction) =>
    writeOfficeShift(scope, stage, action, storage, locks);
  const claims = await Promise.all([
    write("available", receive),
    write("available", receive),
  ]);
  assert.deepEqual(claims, [
    { state: "saved", stage: "requested" },
    { state: "changed" },
  ]);
  assert.deepEqual(await write("requested", inspect), {
    state: "saved",
    stage: "board-read",
  });
  assert.equal(
    (await write("board-read", { ...book, room: "201" })).state,
    "wrong",
  );
  assert.deepEqual(readOfficeShift(scope, storage), {
    state: "ready",
    stage: "board-read",
  });
  assert.deepEqual(await write("board-read", book), {
    state: "saved",
    stage: "booked",
  });
  assert.deepEqual(readOfficeShift(scope, storage), {
    state: "ready",
    stage: "booked",
  });
  assert.deepEqual(await write("booked", report), {
    state: "saved",
    stage: "completed",
  });
  assert.deepEqual(await write("booked", report), { state: "changed" });
  assert.equal(data.get("travel"), "unchanged");
  assert.equal(data.size, 2);
});

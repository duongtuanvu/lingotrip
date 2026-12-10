import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceLifeClock,
  createLifeClock,
} from "../packages/core/life-clock.ts";
import { readLifeSchedule } from "../packages/core/life-schedule.ts";
import { findLifeShiftBoundary } from "../packages/core/life-shift-boundary.ts";

const time = (day: number, hour: number, minute = 0) =>
  createLifeClock((day - 1) * 1440 + hour * 60 + minute);

test("starting or closing exactly on target counts, but a starting origin is never retriggered", () => {
  const prior = time(1, 8, 59);
  const opening = findLifeShiftBoundary("student", prior, 1)!;
  assert.equal(opening.kind, "start");
  assert.equal(opening.session.kind, "study");
  assert.equal(opening.session.startMinuteOfDay, 540);
  assert.equal(opening.remainingMinutes, 0);
  assert.equal(opening.skipsEntireSession, false);
  const atStart = advanceLifeClock(prior, opening.minutesUntilBoundary);
  assert.equal(readLifeSchedule("student", atStart).dayStatus, "active");
  assert.equal(findLifeShiftBoundary("student", atStart, 1), undefined);
  const beforeClose = time(1, 11, 45);
  assert.equal(findLifeShiftBoundary("student", beforeClose, 14), undefined);
  const closing = findLifeShiftBoundary("student", beforeClose, 15)!;
  assert.equal(closing.kind, "end");
  assert.equal(closing.atElapsedMinutes, 720);
  assert.equal(
    readLifeSchedule(
      "student",
      advanceLifeClock(beforeClose, closing.minutesUntilBoundary),
    ).dayStatus,
    "finished",
  );
  assert.equal(findLifeShiftBoundary("student", time(1, 12), 1), undefined);
});

test("overnight and weekend targets use actual role schedules rather than a shared Monday to Friday default", () => {
  const saturday = time(6, 13, 45);
  assert.equal(findLifeShiftBoundary("retail", saturday, 15), undefined);
  assert.equal(
    findLifeShiftBoundary("hospitality", saturday, 15)?.session.weekday,
    "saturday",
  );
  assert.equal(
    findLifeShiftBoundary("hospitality", time(7, 17, 59), 1)?.kind,
    "end",
  );
  const monday = findLifeShiftBoundary("hospitality", time(8, 7), 4 * 1440)!;
  assert.equal(monday.session.day, 10);
  assert.equal(monday.session.startMinuteOfDay, 14 * 60);
  const student = findLifeShiftBoundary("student", time(5, 12), 8 * 1440)!;
  assert.equal(student.session.day, 8);
  assert.equal(student.minutesUntilBoundary, 3 * 1440 - 180);
  assert.equal(student.skipsEntireSession, true);
});

test("manual waits distinguish reaching the opening from missing the full proposed session", () => {
  const prior = time(1, 7, 45);
  assert.equal(findLifeShiftBoundary("office", prior, 14), undefined);
  assert.equal(
    findLifeShiftBoundary("office", prior, 15)?.skipsEntireSession,
    false,
  );
  assert.equal(
    findLifeShiftBoundary("office", prior, 254)?.skipsEntireSession,
    false,
  );
  const full = findLifeShiftBoundary("office", prior, 255)!;
  assert.equal(full.kind, "start");
  assert.equal(full.skipsEntireSession, true);
  assert.equal(full.remainingMinutes, 240);
  const active = findLifeShiftBoundary("office", time(1, 11, 55), 3 * 1440)!;
  assert.equal(active.kind, "end");
  assert.equal(active.minutesUntilBoundary, 5);
});

test("very large waits return the first boundary without clock overflow", () => {
  assert.equal(
    findLifeShiftBoundary("logistics", time(1, 0), Number.MAX_SAFE_INTEGER)
      ?.atElapsedMinutes,
    480,
  );
  assert.equal(
    findLifeShiftBoundary("logistics", time(1, 0, 1), Number.MAX_SAFE_INTEGER),
    undefined,
  );
  const nearEnd = createLifeClock(Number.MAX_SAFE_INTEGER - 1);
  const exact = findLifeShiftBoundary("factory", nearEnd, 1);
  if (exact) assert.equal(exact.atElapsedMinutes, Number.MAX_SAFE_INTEGER);
  assert.equal(findLifeShiftBoundary("factory", nearEnd, 2), undefined);
  for (const invalid of [-1, 0, 1.5, NaN, Infinity])
    assert.equal(
      findLifeShiftBoundary("student", time(1, 0), invalid),
      undefined,
    );
});

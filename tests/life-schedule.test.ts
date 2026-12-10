import assert from "node:assert/strict";
import test from "node:test";
import {
  createLifeClock,
  LIFE_MINUTES_PER_DAY,
} from "../packages/core/life-clock.ts";
import { readLifeSchedule } from "../packages/core/life-schedule.ts";

const at = (day: number, hour: number, minute = 0) =>
  createLifeClock((day - 1) * LIFE_MINUTES_PER_DAY + hour * 60 + minute);

test("logistics distinguishes upcoming, active and completed shifts at exact boundaries", () => {
  const before = readLifeSchedule("logistics", at(1, 7, 59));
  assert.equal(before.dayStatus, "upcoming");
  assert.equal(before.today?.kind, "work");
  assert.deepEqual(before.next, before.today);
  assert.equal(before.minutesUntilNext, 1);
  assert.equal(readLifeSchedule("logistics", at(1, 8)).dayStatus, "active");
  assert.equal(
    readLifeSchedule("logistics", at(1, 11, 59)).dayStatus,
    "active",
  );
  const after = readLifeSchedule("logistics", at(1, 12));
  assert.equal(after.dayStatus, "finished");
  assert.equal(after.next.day, 2);
  assert.equal(after.minutesUntilNext, 20 * 60);
});

test("logistics weekend runs into the next numbered week", () => {
  const weekend = readLifeSchedule("logistics", at(7, 23, 59));
  assert.equal(weekend.dayStatus, "off");
  assert.equal(weekend.today, null);
  assert.equal(weekend.next.weekday, "monday");
  assert.equal(weekend.next.day, 8);
  assert.equal(weekend.minutesUntilNext, 481);
});

test("the service role runs on weekends with different off days", () => {
  const sunday = readLifeSchedule("hospitality", at(7, 14));
  assert.equal(sunday.dayStatus, "active");
  assert.equal(sunday.next.day, 10);
  assert.equal(sunday.next.weekday, "wednesday");
  assert.equal(readLifeSchedule("hospitality", at(8, 14)).dayStatus, "off");
});

test("the student has lessons rather than paid shifts", () => {
  const Monday = readLifeSchedule("student", at(1, 8));
  assert.equal(Monday.dayStatus, "upcoming");
  assert.equal(Monday.next.kind, "study");
  assert.equal(Monday.minutesUntilNext, 60);
  assert.equal(readLifeSchedule("student", at(1, 9)).dayStatus, "active");
});

test("schedule lookup is repeatable and works at the logical clock horizon", () => {
  const clock = createLifeClock(Number.MAX_SAFE_INTEGER);
  const first = readLifeSchedule("student", clock);
  assert.deepEqual(readLifeSchedule("student", clock), first);
  assert(Number.isSafeInteger(first.next.day));
  assert(first.minutesUntilNext > 0 && first.minutesUntilNext <= 7 * 1440);
  assert.equal(clock.elapsedMinutes, Number.MAX_SAFE_INTEGER);
});

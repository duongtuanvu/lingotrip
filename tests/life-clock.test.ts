import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceLifeClock,
  createLifeClock,
  decodeLifeClock,
  LIFE_DAYS_PER_WEEK,
  LIFE_MINUTES_PER_DAY,
  lifeWeekdays,
  readLifeCalendar,
} from "../packages/core/life-clock.ts";

test("Life starts on Monday; explicit minutes change the display without mutating the old snapshot", () => {
  const start = createLifeClock();
  assert.deepEqual(readLifeCalendar(start), {
    day: 1,
    week: 1,
    weekday: "monday",
    minuteOfDay: 0,
    hour: 0,
    minute: 0,
  });
  const next = advanceLifeClock(start, 8 * 60 + 25);
  assert.deepEqual(readLifeCalendar(next), {
    day: 1,
    week: 1,
    weekday: "monday",
    minuteOfDay: 505,
    hour: 8,
    minute: 25,
  });
  assert.deepEqual(start, createLifeClock());
  assert.deepEqual(advanceLifeClock(next, 0), next);
});

test("midnight and the Sunday to Monday boundary increment the correct counters", () => {
  const lastMinute = createLifeClock(LIFE_MINUTES_PER_DAY - 1);
  assert.equal(readLifeCalendar(lastMinute).hour, 23);
  assert.equal(readLifeCalendar(lastMinute).minute, 59);
  assert.deepEqual(readLifeCalendar(advanceLifeClock(lastMinute, 1)), {
    day: 2,
    week: 1,
    weekday: "tuesday",
    minuteOfDay: 0,
    hour: 0,
    minute: 0,
  });
  const minutesPerWeek = LIFE_DAYS_PER_WEEK * LIFE_MINUTES_PER_DAY;
  assert.equal(
    readLifeCalendar(createLifeClock(minutesPerWeek - 1)).weekday,
    "sunday",
  );
  assert.deepEqual(readLifeCalendar(createLifeClock(minutesPerWeek)), {
    day: 8,
    week: 2,
    weekday: "monday",
    minuteOfDay: 0,
    hour: 0,
    minute: 0,
  });
});

test("the saved minute round trips; split advances across weeks equal a single advance", () => {
  for (let day = 0; day < 49; day++) {
    const elapsed = day * LIFE_MINUTES_PER_DAY + 721;
    const clock = createLifeClock(elapsed);
    const restored = decodeLifeClock(JSON.parse(JSON.stringify(clock)));
    assert.deepEqual(restored, clock);
    const view = readLifeCalendar(restored!);
    assert.equal(view.day, day + 1);
    assert.equal(view.week, Math.floor(day / LIFE_DAYS_PER_WEEK) + 1);
    assert.equal(view.weekday, lifeWeekdays[day % LIFE_DAYS_PER_WEEK]);
    assert.equal(view.minuteOfDay, 721);
    assert.deepEqual(
      advanceLifeClock(advanceLifeClock(restored!, 17), 12000),
      advanceLifeClock(clock, 12017),
    );
  }
});

test("decoding never resets, coerces or accepts inherited save fields", () => {
  for (const invalid of [
    null,
    [],
    '{"version":1,"elapsedMinutes":12}',
    {},
    { version: 1 },
    { version: 2, elapsedMinutes: 12 },
    { version: "1", elapsedMinutes: 12 },
    { version: 1, elapsedMinutes: "12" },
    Object.create({ version: 1, elapsedMinutes: 12 }),
  ]) {
    assert.equal(decodeLifeClock(invalid), undefined);
  }
  const source = { version: 1, elapsedMinutes: 12, unused: "ignored" };
  const checked = decodeLifeClock(source);
  source.elapsedMinutes = 30;
  assert.deepEqual(checked, { version: 1, elapsedMinutes: 12 });
});

test("negative, fractional, infinite and overflowing advances are rejected", () => {
  const clock = createLifeClock(2);
  for (const invalid of [-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(
      decodeLifeClock({ version: 1, elapsedMinutes: invalid }),
      undefined,
    );
    assert.throws(() => createLifeClock(invalid), RangeError);
    assert.throws(() => advanceLifeClock(clock, invalid), RangeError);
  }
  const last = createLifeClock(Number.MAX_SAFE_INTEGER - 1);
  const end = advanceLifeClock(last, 1);
  assert.equal(end.elapsedMinutes, Number.MAX_SAFE_INTEGER);
  assert.deepEqual(decodeLifeClock(JSON.parse(JSON.stringify(end))), end);
  const view = readLifeCalendar(end);
  assert.equal(
    (view.day - 1) * LIFE_MINUTES_PER_DAY + view.minuteOfDay,
    Number.MAX_SAFE_INTEGER,
  );
  assert.throws(() => advanceLifeClock(end, 1), RangeError);
});

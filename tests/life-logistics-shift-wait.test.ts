import assert from "node:assert/strict";
import test from "node:test";
import {
  LIFE_MINUTES_PER_DAY,
  advanceLifeClock,
  createLifeClock,
  readLifeCalendar,
} from "../packages/core/life-clock.ts";
import { getLifeLogisticsShiftWait } from "../packages/core/life-logistics-shift-wait.ts";
import { readLifeSchedule } from "../packages/core/life-schedule.ts";

const minute = (day: number, hour: number, minutes = 0) =>
  createLifeClock((day - 1) * LIFE_MINUTES_PER_DAY + hour * 60 + minutes);

test("offers no logistics shortcut during active work, regardless of position in the shift", () => {
  assert.equal(getLifeLogisticsShiftWait(minute(1, 8)), 0);
  assert.equal(getLifeLogisticsShiftWait(minute(1, 11, 59)), 0);
});
test("waits from closing or before opening to the earliest 08:00, not beyond it", () => {
  for (const [clock, day, delta] of [
    [minute(1, 12), 2, 20 * 60],
    [minute(1, 7, 59), 1, 1],
    [minute(5, 12), 8, 68 * 60],
    [minute(6, 17), 8, 39 * 60],
  ] as const) {
    const before = JSON.stringify(clock);
    assert.equal(getLifeLogisticsShiftWait(clock), delta);
    assert.equal(JSON.stringify(clock), before);
    const result = advanceLifeClock(clock, delta);
    const schedule = readLifeSchedule("logistics", result);
    assert.equal(schedule.dayStatus, "active");
    assert.equal(schedule.today?.day, day);
    assert.equal(readLifeCalendar(result).minuteOfDay, 480);
  }
});
test("invalid counters and overflow cannot produce an advance", () => {
  for (const raw of [
    null,
    { version: 2, elapsedMinutes: 0 },
    { version: 1, elapsedMinutes: -1 },
    { version: 1, elapsedMinutes: 0.5 },
    { version: 1, elapsedMinutes: Infinity },
    createLifeClock(Number.MAX_SAFE_INTEGER),
    createLifeClock(Number.MAX_SAFE_INTEGER - 1),
  ])
    assert.equal(getLifeLogisticsShiftWait(raw), 0);
});

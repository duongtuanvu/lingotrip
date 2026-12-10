import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import { readLifeSchedule } from "../packages/core/life-schedule.ts";
import {
  lifeNpcScheduleProfiles,
  readLifeNpcSchedule,
} from "../packages/core/life-npc-schedule.ts";

const scope = (index: number) => ({
  mode: "life",
  destination: "china",
  world: lifeNpcScheduleProfiles[index].world,
  npcId: lifeNpcScheduleProfiles[index].npcId,
});
const clock = (day: number, minute: number) =>
  createLifeClock((day - 1) * 1440 + minute);
function ready(index: number, day: number, minute: number) {
  const result = readLifeNpcSchedule(scope(index), clock(day, minute));
  assert.equal(result.state, "ready");
  if (result.state !== "ready") throw new Error("Expected supported routine");
  assert.equal(result.interaction, "unchanged");
  return result;
}

test("authored VN labels and exact weekday activity boundaries agree with the existing shift", () => {
  for (const [index, working] of [
    "office-coordinating-meetings",
    "factory-checking-labels",
  ].entries()) {
    const phases = [
      [479, "preparing"],
      [480, working],
      [719, working],
      [720, "lunch-break"],
      [779, "lunch-break"],
      [780, "off-shift"],
    ] as const;
    for (const [minute, code] of phases) {
      const value = ready(index, 1, minute);
      const canonical = readLifeSchedule(
        lifeNpcScheduleProfiles[index].role,
        clock(1, minute),
      );
      assert.equal(value.activity.code, code);
      assert(value.activity.vi.includes(value.npc.name));
      assert.match(value.activity.vi, /\.$/u);
      assert.equal(
        value.appointment.status,
        canonical.dayStatus === "active" ? "now" : "next",
      );
      assert.deepEqual(
        value.appointment.session,
        canonical.dayStatus === "active" ? canonical.today : canonical.next,
      );
      assert.equal(
        value.appointment.minutesUntil,
        canonical.dayStatus === "active" ? 0 : canonical.minutesUntilNext,
      );
    }
  }
  assert.match(ready(0, 1, 480).activity.vi, /Đang làm việc/u);
  assert.match(ready(1, 1, 720).activity.vi, /Nghỉ trưa/u);
});

test("Friday close, weekend and week rollover keep the next appointment within the same role schedule", () => {
  for (const index of [0, 1]) {
    const friday = ready(index, 5, 780);
    assert.equal(friday.appointment.session.day, 8);
    assert.equal(friday.appointment.session.weekday, "monday");
    assert.equal(friday.appointment.minutesUntil, 3 * 1440 + 480 - 780);
    assert.equal(ready(index, 6, 480).activity.code, "day-off");
    assert.equal(ready(index, 7, 1439).activity.code, "day-off");
    const monday = ready(index, 8, 0);
    assert.equal(monday.activity.code, "preparing");
    assert.equal(monday.appointment.minutesUntil, 480);
    assert.equal(monday.appointment.session.day, 8);
  }
});

test("reload from the same canonical clock is deterministic and does not mutate state", () => {
  const saved = Object.freeze(clock(3, 631));
  const snapshot = JSON.stringify(saved);
  assert.deepEqual(
    readLifeNpcSchedule(scope(0), saved),
    readLifeNpcSchedule(scope(0), JSON.parse(snapshot)),
  );
  assert.equal(JSON.stringify(saved), snapshot);
  const horizon = readLifeNpcSchedule(
    scope(1),
    createLifeClock(Number.MAX_SAFE_INTEGER),
  );
  assert(
    horizon.state === "ready" &&
      Number.isSafeInteger(horizon.appointment.minutesUntil),
  );
});

test("only matching Beijing Life map and NPC pairs are supported; corrupt clock does not gate interaction", () => {
  const base = scope(0);
  for (const invalid of [
    { ...base, mode: "travel" },
    { ...base, destination: "uk" },
    { ...base, world: scope(1).world },
    { ...base, npcId: scope(1).npcId },
  ]) {
    assert.deepEqual(readLifeNpcSchedule(invalid, clock(1, 600)), {
      state: "unsupported",
    });
  }
  for (const bad of [
    null,
    { version: 2, elapsedMinutes: 600 },
    { version: 1, elapsedMinutes: -1 },
    { version: 1, elapsedMinutes: NaN },
  ]) {
    assert.deepEqual(readLifeNpcSchedule(base, bad), {
      state: "unavailable",
      npc: lifeNpcScheduleProfiles[0],
      interaction: "unchanged",
    });
  }
});

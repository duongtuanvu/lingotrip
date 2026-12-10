import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceLifeClock,
  createLifeClock,
  readLifeCalendar,
} from "../packages/core/life-clock.ts";
import {
  LIFE_CLOCK_MAX_GAP_MS,
  lifeClockRates,
  readLifeDayPhase,
  sampleLifeClockPulse,
  type LifeClockPulse,
  type LifeClockPulseSession,
  type LifeClockRate,
} from "../packages/core/life-clock-policy.ts";

const sample = (
  session: LifeClockPulseSession | undefined,
  nowMs: number,
  extra: Partial<LifeClockPulse> = {},
) =>
  sampleLifeClockPulse(session, {
    nowMs,
    eligible: true,
    rate: "normal",
    generation: 0,
    ...extra,
  });

test("all preview rates earn exact integer minutes at different heartbeat partitions", () => {
  for (const [rate, expected] of Object.entries(lifeClockRates)) {
    for (const stride of [250, 473, 1000, 1801]) {
      let session;
      let minutes = 0;
      for (let t = 0; ; t = Math.min(t + stride, 60_000)) {
        const step = sample(session, t, { rate: rate as LifeClockRate });
        minutes += step.addedMinutes;
        session = step.session;
        if (t === 60_000) break;
      }
      assert.equal(minutes, expected);
      assert.equal(session?.remainder, 0);
    }
  }
});

test("pause or generation change discards the anchor and saved fraction instead of catching up", () => {
  const first = sample(undefined, 0);
  const partial = sample(first.session, 1500);
  assert.equal(partial.session?.remainder, 15_000);
  const paused = sample(partial.session, 1700, { eligible: false });
  assert.deepEqual(paused, { session: undefined, addedMinutes: 0 });
  const resumed = sample(paused.session, 1701);
  assert.equal(resumed.session?.remainder, 0);
  assert.equal(
    sample(partial.session, 1701, { generation: 1 }).session?.remainder,
    0,
  );
  assert.equal(sample(undefined, 86_400_000).addedMinutes, 0);
});

test("rate change counts only the new eligible intervals, without re-rating past work", () => {
  const slow = sample(undefined, 0, { rate: "slow" });
  const observed = sample(slow.session, 2_000, { rate: "slow" });
  assert.equal(observed.session?.remainder, 10_000);
  const switched = sample(observed.session, 2_100, { rate: "fast" });
  assert.equal(switched.addedMinutes, 0);
  assert.equal(switched.session?.remainder, 10_000);
  const forward = sample(switched.session, 4_100, { rate: "fast" });
  const whole = sample(forward.session, 4_600, { rate: "fast" });
  assert.equal(whole.addedMinutes, 1);
  assert.equal(whole.session?.remainder, 0);
});

test("reject bad samples, os sleep, resumed tabs, backward time and out-of-budget input", () => {
  const first = sample(undefined, 1000);
  assert.equal(sample(first.session, 999).session?.remainder, 0);
  assert.equal(
    sample(first.session, 1000 + LIFE_CLOCK_MAX_GAP_MS).session?.remainder,
    20_000,
  );
  assert.equal(
    sample(first.session, 1001 + LIFE_CLOCK_MAX_GAP_MS).session?.remainder,
    0,
  );
  assert.equal(sample(first.session, 360_000).addedMinutes, 0);
  for (const bad of [NaN, Infinity, -1, 0.75, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(sample(first.session, bad).session, undefined);
  }
  assert.equal(
    sample(first.session, 2000, { rate: "turbo" as LifeClockRate }).session,
    undefined,
  );
  assert.equal(
    sample(first.session, 2000, { generation: -1 }).session,
    undefined,
  );
  const big = sample(undefined, Number.MAX_SAFE_INTEGER);
  assert.equal(sample(big.session, Number.MAX_SAFE_INTEGER).addedMinutes, 0);
});

test("day phase boundaries and midnight/week rollover use the canonical clock", () => {
  const phases = [
    [0, "night"],
    [359, "night"],
    [360, "morning"],
    [659, "morning"],
    [660, "midday"],
    [839, "midday"],
    [840, "afternoon"],
    [1079, "afternoon"],
    [1080, "evening"],
    [1259, "evening"],
    [1260, "night"],
  ] as const;
  for (const [minute, phase] of phases)
    assert.equal(readLifeDayPhase(createLifeClock(minute)), phase);

  const session = sample(undefined, 0, { rate: "fast" }).session;
  const ran = sample(sample(session, 2000, { rate: "fast" }).session, 3000, {
    rate: "fast",
  });
  const newWeek = advanceLifeClock(
    createLifeClock(7 * 1440 - 1),
    ran.addedMinutes,
  );
  assert.equal(readLifeCalendar(newWeek).week, 2);
  assert.equal(readLifeCalendar(newWeek).day, 8);
  assert.equal(readLifeDayPhase(newWeek), "night");
  assert.throws(
    () =>
      advanceLifeClock(
        createLifeClock(Number.MAX_SAFE_INTEGER),
        ran.addedMinutes,
      ),
    RangeError,
  );
});

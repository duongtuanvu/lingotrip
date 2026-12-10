import assert from "node:assert/strict";
import test from "node:test";
import {
  pulseFactoryWork,
  type FactoryWorkFrame,
  type FactoryWorkPulse,
} from "../apps/web/src/life-factory-work-cycle.ts";

const active: FactoryWorkPulse = {
  activity: "factory-checking-labels",
  settledAtWork: true,
  paused: false,
  reducedMotion: false,
  deltaMs: 100,
};
const advance = (steps: number) =>
  Array.from({ length: steps }).reduce<FactoryWorkFrame | undefined>(
    (prev) => pulseFactoryWork(prev, active),
    undefined,
  )!;

test("active at work displays independent pick/read/return cycle and loops", () => {
  assert.deepEqual(
    [1, 7, 23, 29, 42].map((n) => advance(n).pose),
    ["pick-label", "read-label", "return-label", "idle", "pick-label"],
  );
  assert.equal(advance(42).elapsedMs, 0);
});

test("off shift, unreadable schedule and moving reset pose and elapsed", () => {
  for (const change of [
    { activity: "lunch-break" },
    { activity: undefined },
    { settledAtWork: false },
  ] as const)
    assert.deepEqual(pulseFactoryWork(advance(8), { ...active, ...change }), {
      elapsedMs: 0,
      pose: "idle",
    });
});

test("a modal, reduced motion or hidden tick does not advance time", () => {
  const prev = advance(8);
  assert.deepEqual(pulseFactoryWork(prev, { ...active, paused: true }), {
    elapsedMs: 800,
    pose: "idle",
  });
  assert.deepEqual(pulseFactoryWork(prev, { ...active, reducedMotion: true }), {
    elapsedMs: 800,
    pose: "read-label",
  });
  for (const deltaMs of [Infinity, NaN, -10, 12000])
    assert.deepEqual(pulseFactoryWork(prev, { ...active, deltaMs }), prev);
  assert.equal(
    pulseFactoryWork(prev, { ...active, deltaMs: 250 }).elapsedMs,
    900,
  );
  assert.equal(
    pulseFactoryWork({ elapsedMs: NaN, pose: "return-label" }, active)
      .elapsedMs,
    100,
  );
});

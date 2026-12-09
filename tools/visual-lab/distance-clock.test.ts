import assert from "node:assert/strict";
import test from "node:test";
import { createDistanceClock } from "./distance-clock.ts";

test("travel, not a timer or a direction intent, selects the atlas frame", () => {
  const clock = createDistanceClock({
    strideWorldUnits: 0.8,
    frameCount: 8,
    maxContinuousStep: 0.3,
  });
  const begin = clock.reset();
  const p = { x: 0.2, y: 0 };
  const result = clock.advance(begin, { x: 0, y: 0 }, p);
  assert.equal(result.frame, 2);
  assert.equal(clock.advance(result, p, p), result, "idle or collision");
  assert.equal(clock.advance(result, p, { x: 0.2, y: -0.1 }).frame, 3);
});

test("split updates and diagonal input cover the same real distance", () => {
  const clock = createDistanceClock({
    strideWorldUnits: 0.8,
    frameCount: 8,
    maxContinuousStep: 0.3,
  });
  const at = (distance: number) => ({
    x: distance / Math.SQRT2,
    y: -distance / Math.SQRT2,
  });
  const full = clock.advance(clock.reset(), at(0), at(0.205));
  const partial = clock.advance(
    clock.advance(clock.reset(), at(0), at(0.1)),
    at(0.1),
    at(0.205),
  );
  assert.equal(full.frame, partial.frame);
  assert.ok(Math.abs(full.distanceInCycle - partial.distanceInCycle) < 1e-12);
});

test("wraps the cycle and resets on portal or other discontinuity", () => {
  const clock = createDistanceClock({
    strideWorldUnits: 0.8,
    frameCount: 8,
    maxContinuousStep: 0.3,
  });
  let state = clock.reset();
  for (let i = 0; i < 4; i++) {
    state = clock.advance(
      state,
      { x: i * 0.2, y: 0 },
      { x: (i + 1) * 0.2, y: 0 },
    );
  }
  assert.equal(state.frame, 0);
  assert.equal(state.distanceInCycle, 0);
  const jump = clock.advance(state, { x: 0, y: 0 }, { x: 4, y: 7 });
  assert.deepEqual(jump, clock.reset());
});

test("rejects invalid world/atlas configuration", () => {
  assert.throws(
    () =>
      createDistanceClock({
        strideWorldUnits: 0,
        frameCount: 6,
        maxContinuousStep: 0.3,
      }),
    RangeError,
  );
});

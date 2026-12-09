import assert from "node:assert/strict";
import test from "node:test";
import { fitWithinScene, followCenter } from "./camera-controls.ts";

test("clamps a followed actor to the viewport-safe limits at a wide zoom", () => {
  const bounds = { left: -200, right: 200, top: -80, bottom: 300 };
  const viewport = { width: 200, height: 200 };
  assert.deepEqual(fitWithinScene({ x: -999, y: 999 }, bounds, viewport, 2), {
    x: -150,
    y: 250,
    zoom: 2,
  });
  assert.deepEqual(
    fitWithinScene({ x: 90, y: 90 }, bounds, { width: 600, height: 600 }, 1),
    {
      x: 0,
      y: 110,
      zoom: 1,
    },
  );
});

test("both axes follow with bounded smoothing or snap for reduced motion", () => {
  const from = { x: 20, y: 80 },
    to = { x: 110, y: 160, zoom: 1.5 };
  const step = followCenter(from, to, 16.67, false);
  assert.ok(
    step.x > from.x && step.x < to.x && step.y > from.y && step.y < to.y,
  );
  assert.deepEqual(followCenter(from, to, 16.67, true), to);
  assert.deepEqual(followCenter(from, to, -5, false), { ...from, zoom: 1.5 });
});

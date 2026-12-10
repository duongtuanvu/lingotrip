import assert from "node:assert/strict";
import test from "node:test";
import {
  canvasDensity,
  maxCanvasPixels,
} from "../apps/web/src/canvas-density.ts";

test("chooses 3× on DPR3, 2× on DPR2, 1× on standard displays", () => {
  assert.equal(canvasDensity(345, 428, 3, true, true), 3);
  assert.equal(canvasDensity(345, 428, 2, true, true), 2);
  assert.equal(canvasDensity(345, 428, 1, true, true), 1);
});
test("adapts to frame area, classic mode, and manual fallback", () => {
  assert.equal(canvasDensity(900, 540, 3, true, true), 2);
  assert.equal(canvasDensity(1200, 700, 3, true, true), 1);
  assert.equal(canvasDensity(345, 428, 3, true, false), 1);
  assert.equal(canvasDensity(345, 428, 3, false, true), 1);
  assert.equal(canvasDensity(0, 428, 3, true, true), 1);
  assert.ok(
    canvasDensity(800, 600, 3, true, true) ** 2 * 800 * 600 <= maxCanvasPixels,
  );
});

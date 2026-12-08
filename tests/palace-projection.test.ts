import assert from "node:assert/strict";
import test from "node:test";
import {
  palaceFrame,
  palaceProject,
  palaceScale,
  palaceUnproject,
} from "../apps/web/src/palace-projection.ts";

const world = { width: 16, height: 14 };

test("courtyard projection and tap inverse agree across the paving", () => {
  for (let x = 0; x <= world.width; x += 0.5)
    for (let y = 0; y <= world.height; y += 0.5) {
      const screen = palaceProject({ x, y }, world);
      const back = palaceUnproject(screen, world);
      assert.ok(Math.abs(x - back.x) < 1e-9 && Math.abs(y - back.y) < 1e-9);
      assert.ok(screen.x > 0 && screen.x < palaceFrame.width);
      assert.ok(screen.y >= 320 && screen.y < palaceFrame.height);
    }
});

test("screen width and actor scale increase toward the camera", () => {
  const far = palaceProject({ x: 0, y: 0 }, world);
  const near = palaceProject({ x: 0, y: world.height }, world);
  assert.ok(far.x > near.x);
  assert.ok(far.y < near.y);
  assert.ok(palaceScale(far.y) < palaceScale(near.y));
});

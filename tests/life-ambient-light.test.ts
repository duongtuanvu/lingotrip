import assert from "node:assert/strict";
import test from "node:test";
import {
  lifeAmbientBounds,
  lifeAmbientPalette,
  LIFE_AMBIENT_DEPTH,
} from "../apps/web/src/life-ambient-light.ts";

test("day stays neutral; evening and night tint are bounded and below badges", () => {
  for (const phase of [undefined, "morning", "midday", "afternoon"] as const)
    assert.equal(lifeAmbientPalette(phase).alpha, 0);
  const dusk = lifeAmbientPalette("evening");
  const night = lifeAmbientPalette("night");
  assert.ok(dusk.alpha > 0 && dusk.alpha < night.alpha && night.alpha < 0.15);
  assert.notEqual(dusk.color, night.color);
  assert.ok(LIFE_AMBIENT_DEPTH < 3000);
});

test("tint covers projected corners and tall props without using camera state", () => {
  const b = lifeAmbientBounds({ width: 17, height: 14 }, ({ x, y }) => ({
    x: 31 * (x - y),
    y: 22 * (x + y),
  }));
  assert.deepEqual(b, { left: -594, top: -240, width: 1281, height: 1082 });
});

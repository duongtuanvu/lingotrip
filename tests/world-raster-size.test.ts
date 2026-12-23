import assert from "node:assert/strict";
import { test } from "node:test";
import { worldRasterSize } from "../apps/web/src/world3d/raster-size.ts";

test("still Retina scene and saved labels match the final 2x canvas, not a 1.8x intermediate", () => {
  const idle = worldRasterSize(375, 812, 750, 1624, true);
  assert.deepEqual(idle.frame, [750, 1624]);
  assert.deepEqual(idle.scene, idle.frame);
  const moving = worldRasterSize(375, 812, 750, 1624, false);
  assert.deepEqual(moving.frame, idle.frame);
  assert.ok(moving.scene[0] <= 375 * 1.8 && moving.scene[1] <= 812 * 1.8);
});
test("thin 1x edges get a single supersampled still without changing motion resolution", () => {
  assert.deepEqual(
    worldRasterSize(1280, 720, 1280, 720, true).scene,
    [1920, 1080],
  );
  assert.deepEqual(
    worldRasterSize(1280, 720, 1280, 720, false).scene,
    [1280, 720],
  );
});
test("all drawing targets stay within 2.1MP at high DPI and oversized desktops", () => {
  for (const [w, h, d] of [
    [375, 812, 3],
    [768, 1024, 2],
    [3840, 2160, 2],
    [5120, 2880, 1],
  ]) {
    for (const resting of [true, false]) {
      const { scene, frame } = worldRasterSize(w, h, w * d, h * d, resting);
      for (const [sw, sh] of [scene, frame]) {
        assert.ok(sw >= 1 && sh >= 1 && sw * sh <= 2_100_000);
        assert.ok(Math.abs(sw / sh - w / h) < 0.004);
      }
    }
  }
});

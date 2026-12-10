import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  isRestaurantDoubleTap,
  restaurantJumpDuration,
  restaurantJumpHeight,
  stepRestaurantZoom,
} from "../apps/web/src/restaurant-pilot-controls.ts";

test("zoom steps stay within both bounds", () => {
  assert.equal(stepRestaurantZoom(0, -1), 0);
  assert.equal(stepRestaurantZoom(1, 1), 2);
  assert.equal(stepRestaurantZoom(3, 1), 3);
  assert.equal(stepRestaurantZoom(2, -1), 1);
});
test("double taps must be close in both space and time", () => {
  const at = { x: 100, y: 60, time: 1000 };
  assert.ok(isRestaurantDoubleTap(at, { x: 102, y: 65, time: 1190 }));
  assert.ok(!isRestaurantDoubleTap(at, { x: 144, y: 60, time: 1100 }));
  assert.ok(!isRestaurantDoubleTap(at, { x: 100, y: 60, time: 1280 }));
});
test("the jump starts and ends at ground height and respects reduced motion", () => {
  assert.equal(restaurantJumpHeight(0, false), 0);
  assert.equal(restaurantJumpHeight(restaurantJumpDuration / 2, false), 17);
  assert.equal(restaurantJumpHeight(restaurantJumpDuration, false), 0);
  assert.equal(restaurantJumpHeight(restaurantJumpDuration / 2, true), 0);
});

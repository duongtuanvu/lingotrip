import assert from "node:assert/strict";
import test from "node:test";
import { restaurantMealOverlay } from "../apps/web/src/restaurant-meal-overlay.ts";

test("desktop prefers a side with space and clears the character", () => {
  const right = restaurantMealOverlay(1190, 660, 540, 340, 1.15);
  assert(right.x >= 579);
  const left = restaurantMealOverlay(1190, 660, 1020, 340, 1.15);
  assert(left.x + left.width <= 981);
});

test("mobile positions either above the head or below the chair and remains inset", () => {
  const above = restaurantMealOverlay(360, 515, 180, 390, 0.95);
  assert.equal(above.above, true);
  assert(above.y < 305 && above.y - above.height >= 64);
  const below = restaurantMealOverlay(360, 515, 175, 150, 0.95);
  assert.equal(below.above, false);
  assert(below.y >= 169 && below.y + below.height <= 451);
  assert(above.x >= 10 && above.x + above.width <= 350);
});

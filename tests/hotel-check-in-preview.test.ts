import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceHotelCheckIn,
  hotelCheckInPreview,
} from "../apps/web/src/hotel-check-in-preview.ts";

test("hotel check-in is on by default for the current renderer", () => {
  assert.equal(hotelCheckInPreview(""), true);
  assert.equal(hotelCheckInPreview("?visual-style=classic"), false);
  assert.equal(hotelCheckInPreview("?map-actions=off"), false);
  assert.equal(
    hotelCheckInPreview(
      "?visual-style=cartoon&map-actions=preview&hotel=legacy",
    ),
    false,
  );
  assert.equal(
    hotelCheckInPreview("?visual-style=cartoon&map-actions=preview"),
    true,
  );
});

test("simulated room card cannot be collected before verification or issued twice", () => {
  assert.equal(advanceHotelCheckIn("awaiting", "collect-card"), "awaiting");
  assert.equal(
    advanceHotelCheckIn("awaiting", "reservation-confirmed"),
    "ready",
  );
  assert.equal(advanceHotelCheckIn("ready", "reservation-confirmed"), "ready");
  assert.equal(advanceHotelCheckIn("ready", "collect-card"), "collected");
  assert.equal(advanceHotelCheckIn("collected", "collect-card"), "collected");
  assert.equal(
    advanceHotelCheckIn("collected", "reservation-confirmed"),
    "collected",
  );
});

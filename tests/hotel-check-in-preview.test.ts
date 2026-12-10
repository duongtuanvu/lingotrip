import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceHotelCheckIn,
  hotelCheckInPreview,
} from "../apps/web/src/hotel-check-in-preview.ts";

test("hotel check-in is limited to the opted-in current map renderer", () => {
  assert.equal(hotelCheckInPreview(""), false);
  assert.equal(hotelCheckInPreview("?visual-style=cartoon"), false);
  assert.equal(hotelCheckInPreview("?map-actions=preview"), false);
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

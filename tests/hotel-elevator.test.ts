import assert from "node:assert/strict";
import test from "node:test";
import {
  hotelElevatorDestination,
  hotelElevatorStops,
} from "../apps/web/src/hotel-elevator.ts";

test("hotel elevator shows two stops and uses the existing doors in both directions", () => {
  assert.deepEqual(
    hotelElevatorStops.map(({ floor, label }) => [floor, label]),
    [
      [1, "Sảnh (tầng 1)"],
      [2, "Phòng nghỉ (tầng 2)"],
    ],
  );
  assert.deepEqual(hotelElevatorDestination("hotel", 2), {
    from: "hotel",
    portalId: "to-guest-room",
    target: "hotel-guest-room",
  });
  assert.deepEqual(hotelElevatorDestination("hotel-guest-room", 1), {
    from: "hotel-guest-room",
    portalId: "leave-guest-room",
    target: "hotel",
  });
});

test("hotel elevator does not dispatch same-floor, foreign-map or invalid requests", () => {
  assert.equal(hotelElevatorDestination("hotel", 1), undefined);
  assert.equal(hotelElevatorDestination("hotel-guest-room", 2), undefined);
  for (const floor of [1, 2]) {
    assert.equal(hotelElevatorDestination("dongcheng", floor), undefined);
  }
  for (const floor of [0, 3, 1.5, NaN, Infinity]) {
    assert.equal(hotelElevatorDestination("hotel", floor), undefined);
    assert.equal(
      hotelElevatorDestination("hotel-guest-room", floor),
      undefined,
    );
  }
});

import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance } from "../packages/core/world.ts";
import { airportArrivals } from "../apps/web/src/airport-arrivals.ts";
import { beihaiPark } from "../apps/web/src/beihai-park.ts";
import { hotelGuestRoom } from "../apps/web/src/hotel-guest-room.ts";
import { hotelInterior } from "../apps/web/src/hotel-interior.ts";
import { londonCafeInterior } from "../apps/web/src/london-cafe-interior.ts";
import { londonTubePlatform } from "../apps/web/src/london-tube-platform.ts";
import { stationPlatform } from "../apps/web/src/station-platform.ts";
import { stationTrainVestibule } from "../apps/web/src/station-train-vestibule.ts";
import { tutorialCourtyard } from "../apps/web/src/tutorial-courtyard.ts";
import { tutorialStation } from "../apps/web/src/tutorial-station.ts";
import {
  physicalSeatApproach,
  physicalSeatTarget,
  physicalSeatTexture,
} from "../apps/web/src/physical-seat.ts";

const preview = "?map-actions=preview&visual-style=cartoon";
const seats = [
  ["beihai", "leisure-bench", beihaiPark],
  ["hotel", "lobby-seats", hotelInterior],
  ["hotel-guest-room", "guest-room-chair", hotelGuestRoom],
  ["dongzhimen", "priority-seats", stationPlatform],
  ["dongzhimen-train-vestibule", "station-train-bench", stationTrainVestibule],
  ["pek-arrivals", "waiting-area", airportArrivals],
  ["london-cafe", "cafe-banquette", londonCafeInterior],
  ["london-tube", "tube-bench", londonTubePlatform],
  ["courtyard", "greeting-bench", tutorialCourtyard],
  ["station", "station-seating-a", tutorialStation],
] as const;

test("physical seating is limited to explicit Cartoon action preview and actual seated art", () => {
  assert.equal(physicalSeatTarget("beihai", "leisure-bench", ""), undefined);
  assert.equal(
    physicalSeatTarget("beihai", "leisure-bench", "?visual-style=cartoon"),
    undefined,
  );
  assert.equal(
    physicalSeatTarget("beihai", "leisure-bench", "?map-actions=preview"),
    undefined,
  );
  assert.equal(physicalSeatTarget("beihai", "nonexistent", preview), undefined);
  assert.equal(physicalSeatTexture("player"), undefined);
  assert.equal(
    physicalSeatTexture("traveler-female"),
    "pilot-seat-female-pose",
  );
  assert.equal(physicalSeatTexture("traveler-male"), "pilot-seat-male-pose");
});

for (const [worldId, id, layered] of seats) {
  test(`${worldId}/${id}: real furniture, reachable and safe logical position`, () => {
    const world = layered(worldById.get(worldId)!);
    assert.ok(physicalSeatTarget(worldId, id, preview));
    const bench = world.entities.find((entity) => entity.id === id);
    assert.ok(bench);
    const reachable = physicalSeatApproach(world, bench, world.spawn);
    assert.ok(reachable, `Missing stand position for ${id}`);
    assert.ok(canStand(world, reachable.point));
    assert.ok(reachable.path.every((point) => canStand(world, point)));
    assert.ok(
      distance(reachable.path.at(-1) ?? world.spawn, reachable.point) <= 0.17,
    );
    const adjacent = physicalSeatApproach(world, bench, reachable.point);
    assert.ok(adjacent);
    assert.deepEqual(adjacent.path, []);
  });
}

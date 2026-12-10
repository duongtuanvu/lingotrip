import { strict as assert } from "node:assert";
import { test } from "node:test";
import { canStand, route } from "../../packages/core/world.ts";
import {
  fareGate,
  kiosk,
  metroFloorY,
  metroRoom,
  platformInspection,
  platformSprites,
  wayfinding,
} from "./metro-room.ts";
import { roomGeometry, rooms } from "./rooms.ts";

test("metro model placement keeps the closed gate solid with paths around it", () => {
  const room = roomGeometry(metroRoom);
  assert.ok(canStand(room, metroRoom.spawn));
  assert.equal(canStand(room, fareGate.visualAnchor!), false);
  assert.equal(canStand(room, kiosk.visualAnchor!), false);
  assert.equal(canStand(room, wayfinding.visualAnchor!), false);
  for (const [from, to] of [
    [metroRoom.spawn, kiosk.approach],
    [kiosk.approach, fareGate.approach],
    [fareGate.approach, platformInspection.approach],
  ]) {
    const steps = route(room, from!, to!);
    assert.ok(steps.length > 0 && steps.every((p) => canStand(room, p)));
  }
  assert.equal(
    Object.values(rooms)
      .flatMap(({ props }) => props)
      .some(({ exit }) => exit === "metro"),
    false,
  );
});

test("tactile modules meet at the seam but do not make track side walkable", () => {
  const room = roomGeometry(metroRoom);
  for (const [i, tile] of platformSprites.entries()) {
    assert.ok(Math.abs(tile.rootDownPx / tile.floorOneMetreZ - 0.1415) < 1e-7);
    if (i > 0)
      assert.ok(Math.abs(tile.x - platformSprites[i - 1]!.x - 2.4) < 1e-7);
  }
  assert.equal(canStand(room, { x: 6, y: metroFloorY + 0.08 }), false);
  const targetOutside = { x: 6, y: metroFloorY + 0.08 };
  const stops = route(room, platformInspection.approach, targetOutside);
  assert.ok(stops.every((p) => canStand(room, p)));
  assert.notDeepEqual(stops.at(-1), targetOutside);
});

import assert from "node:assert/strict";
import test from "node:test";
import { canStand } from "../../packages/core/world.ts";
import { buildMinimap } from "./minimap-model.ts";
import { roomGeometry, rooms, type Room } from "./rooms.ts";

test("occupancy samples mirror the real collision grid in all Lab rooms", () => {
  for (const room of Object.values(rooms)) {
    const map = buildMinimap(room, room.spawn);
    const coords = new Set(map.walkable.map(({ x, y }) => `${x},${y}`));
    for (let y = 0; y < room.height; y += map.cell)
      for (let x = 0; x < room.width; x += map.cell)
        assert.equal(
          coords.has(`${x},${y}`),
          canStand(roomGeometry(room), {
            x: x + map.cell / 2,
            y: y + map.cell / 2,
          }),
        );
    assert.ok(coords.size > 0, room.id);
  }
});

test("shows four real street doors, but excludes the planter and bicycle rack", () => {
  const map = buildMinimap(rooms.street, rooms.street.spawn);
  assert.deepEqual(map.exits.map(({ to }) => to).sort(), [
    "apartment",
    "cafe",
    "store",
    "workplace",
  ]);
  assert.ok(
    !map.exits.some(
      ({ id }) => id === "street-planter" || id === "street-bike-rack",
    ),
  );
});

test("excludes a door across isolated terrain while listing it from the other side", () => {
  const isolated: Room = {
    ...rooms.street,
    walkable: [
      { left: 0, top: 1.65, right: 1.8, bottom: 4 },
      { left: 6.9, top: 1.65, right: 10, bottom: 8 },
    ],
  };
  assert.deepEqual(
    buildMinimap(isolated, { x: 7.25, y: 5.25 }).exits.map(({ to }) => to),
    ["apartment"],
  );
  assert.deepEqual(
    buildMinimap(isolated, { x: 0.68, y: 2.25 }).exits.map(({ to }) => to),
    ["store"],
  );
});

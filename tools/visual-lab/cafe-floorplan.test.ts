import assert from "node:assert/strict";
import { test } from "node:test";
import { canStand, distance, route } from "../../packages/core/world.ts";
import { roomGeometry, rooms } from "./rooms.ts";

test("all shop and café targets have standing approaches connected to the entry", () => {
  const world = roomGeometry(rooms.cafe);
  assert.ok(canStand(world, world.spawn));
  for (const prop of rooms.cafe.props) {
    assert.ok(canStand(world, prop.approach), `${prop.id} blocks approach`);
    const path = route(world, world.spawn, prop.approach);
    assert.ok(path.length > 0, `${prop.id} has no path`);
    assert.ok(path.every((point) => canStand(world, point)));
    assert.ok(
      distance(path.at(-1)!, prop.approach) < 0.02,
      `${prop.id}: stopped short`,
    );
  }
});

test("café door returns next to its own entrance, distinct from the lobby portal and street spawn", () => {
  const street = roomGeometry(rooms.street);
  const cafeDoor = rooms.street.props.find(({ id }) => id === "street-cafe")!;
  const lobbyDoor = rooms.street.props.find(({ id }) => id === "street-door")!;
  const exit = rooms.cafe.props.find(({ id }) => id === "cafe-door")!;
  assert.equal(cafeDoor.exit, "cafe");
  assert.equal(lobbyDoor.exit, "apartment");
  assert.equal(exit.exit, "street");
  assert.deepEqual(exit.arrival, cafeDoor.approach);
  assert.notDeepEqual(exit.arrival, lobbyDoor.approach);
  assert.notDeepEqual(exit.arrival, street.spawn);
  assert.ok(canStand(street, exit.arrival!));
});

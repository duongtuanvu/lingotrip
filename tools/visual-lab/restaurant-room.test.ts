import { strict as assert } from "node:assert";
import { test } from "node:test";
import { canStand, project, route } from "../../packages/core/world.ts";
import {
  diningChair,
  diningTable,
  restaurantRoom,
  servingCounter,
} from "./restaurant-room.ts";
import { roomGeometry, rooms } from "./rooms.ts";

test("stairs-free dining path remains open around actual chair, table and counter colliders", () => {
  const world = roomGeometry(restaurantRoom);
  for (const prop of restaurantRoom.props) {
    assert.equal(canStand(world, prop.visualAnchor!), false, prop.id);
    assert.ok(canStand(world, prop.approach), prop.id);
    const path = route(world, restaurantRoom.spawn, prop.approach);
    assert.ok(
      path.length > 0 && path.every((p) => canStand(world, p)),
      prop.id,
    );
  }
  for (const [a, b] of [
    [diningTable, diningChair],
    [diningChair, servingCounter],
  ] as const)
    assert.deepEqual(route(world, a.approach, b.approach).at(-1), b.approach);
  assert.equal(
    Object.values(rooms)
      .flatMap(({ props }) => props)
      .some(({ exit }) => exit === "restaurant"),
    false,
  );
});

test("public dining and service approaches stay in front of the artwork depth edge", () => {
  for (const prop of [diningTable, diningChair, servingCounter]) {
    assert.ok(
      project(prop.approach).y >
        project({ x: prop.footprint.right, y: prop.footprint.bottom }).y,
      prop.id,
    );
  }
});

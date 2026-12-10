import assert from "node:assert/strict";
import { test } from "node:test";
import { canStand, distance, route } from "../../packages/core/world.ts";
import { roomGeometry, rooms } from "./rooms.ts";

test("retail entrance, clear aisle and both shelf and cashier approaches are connected", () => {
  const scene = roomGeometry(rooms.store);
  assert.ok(canStand(scene, scene.spawn));
  for (const { id, approach, footprint } of rooms.store.props) {
    const midpoint = {
      x: (footprint.left + footprint.right) / 2,
      y: (footprint.top + footprint.bottom) / 2,
    };
    assert.ok(
      !canStand(scene, midpoint),
      id + ": physical object blocks traversal",
    );
    assert.ok(canStand(scene, approach), id + ": reachable standing location");
    const path = route(scene, scene.spawn, approach);
    assert.ok(path.length > 0, id + ": path exists");
    assert.ok(path.every((p) => canStand(scene, p)));
    assert.ok(
      distance(path.at(-1)!, approach) < 0.02,
      id + ": path ends by actual object",
    );
  }
});

test("retail, cafe and lobby use separate targets and the shop returns to its own storefront", () => {
  const street = roomGeometry(rooms.street);
  const retail = rooms.street.props.find(({ id }) => id === "street-store")!;
  const cafe = rooms.street.props.find(({ id }) => id === "street-cafe")!;
  const lobby = rooms.street.props.find(({ id }) => id === "street-door")!;
  const exit = rooms.store.props.find(({ id }) => id === "store-door")!;
  assert.equal(retail.exit, "store");
  assert.equal(cafe.exit, "cafe");
  assert.equal(lobby.exit, "apartment");
  assert.notDeepEqual(exit.arrival, cafe.approach);
  assert.notDeepEqual(exit.arrival, street.spawn);
  assert.equal(exit.exit, "street");
  assert.deepEqual(retail.approach, exit.arrival);
  assert.ok(canStand(street, exit.arrival!));
});

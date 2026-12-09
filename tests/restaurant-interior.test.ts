import test from "node:test";
import assert from "node:assert/strict";
import {
  isRestaurantDoor,
  restaurantArrival,
  restaurantInterior,
  usesLayeredRestaurant,
} from "../apps/web/src/restaurant-interior.ts";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, route } from "../packages/core/world.ts";

test("restaurant preview retains the two paired portal IDs and keeps all labeled points reachable", () => {
  const preview = "?interior=restaurant";
  const base = worldById.get("restaurant")!;
  const hutong = worldById.get("hutong")!;
  const dining = restaurantInterior(base);
  assert.equal(base.navigation, undefined);
  assert.deepEqual(
    dining.entities.map((e) => e.id),
    base.entities.map((e) => e.id),
  );
  assert.equal(base.entities.find((e) => e.id === "hot-food-display")?.x, 4.7);
  assert.ok(usesLayeredRestaurant(dining.id, preview));
  assert.ok(!usesLayeredRestaurant(hutong.id, preview));
  assert.ok(!usesLayeredRestaurant(dining.id, ""));
  assert.ok(isRestaurantDoor(hutong.id, "dine", preview));
  assert.ok(!isRestaurantDoor(hutong.id, "marketside", preview));
  const inAt = restaurantArrival("hutong", "dine", "restaurant", preview)!;
  const outAt = restaurantArrival(
    "restaurant",
    "leave-food",
    "hutong",
    preview,
  )!;
  assert.ok(canStand(dining, inAt));
  assert.ok(
    canStand(
      { ...hutong, entities: hutong.entities.filter((e) => e.label) },
      outAt,
    ),
  );
  assert.ok(!canStand(dining, dining.entities.find((e) => e.id === "table1")!));
  for (const e of dining.entities.filter((e) => e.label)) {
    const point = dining.navigation!.approaches[e.id];
    assert.ok(point, e.id);
    const stop = route(dining, inAt, point, 0.11).at(-1) ?? inAt;
    assert.ok(distance(stop, point) < 0.18, e.id);
  }
  assert.equal(
    restaurantArrival("hutong", "dine", "restaurant", ""),
    undefined,
  );
});

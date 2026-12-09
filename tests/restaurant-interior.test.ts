import test from "node:test";
import assert from "node:assert/strict";
import {
  isRestaurantDoor,
  restaurantArrival,
  restaurantInterior,
  restaurantFixtureHeight,
  restaurantThreshold,
  usesLayeredRestaurant,
} from "../apps/web/src/restaurant-interior.ts";
import { browserSavePosition } from "../apps/web/src/save.ts";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, route } from "../packages/core/world.ts";

test("restaurant preview retains the two paired portal IDs and keeps all labeled points reachable", () => {
  const preview = "";
  const base = worldById.get("restaurant")!;
  const hutong = worldById.get("hutong")!;
  const dining = restaurantInterior(base);
  assert.equal(base.navigation, undefined);
  assert.deepEqual(
    dining.entities.slice(0, base.entities.length).map((e) => e.id),
    base.entities.map((e) => e.id),
  );
  assert.ok(dining.entities.slice(base.entities.length).every((e) => !e.label));
  assert.equal(base.entities.find((e) => e.id === "hot-food-display")?.x, 4.7);
  assert.ok(usesLayeredRestaurant(dining.id, preview));
  assert.ok(!usesLayeredRestaurant(hutong.id, preview));
  assert.ok(!usesLayeredRestaurant(dining.id, "?restaurant=legacy"));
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
    restaurantArrival("hutong", "dine", "restaurant", "?restaurant=legacy"),
    undefined,
  );
});

test("the cutaway boundary only admits floor movement through the open threshold", () => {
  const base = worldById.get("restaurant")!;
  const layered = restaurantInterior(base);
  const { x, y, left, right, front } = restaurantThreshold;
  assert.ok(canStand(layered, { x, y: (y + front) / 2 }));
  assert.ok(!canStand(layered, { x: left - 0.28, y: (y + front) / 2 }));
  assert.ok(!canStand(layered, { x: right + 0.28, y: (y + front) / 2 }));
  assert.ok(
    route(layered, { x: 5.25, y: 8.75 }, { x, y: front - 0.11 }, 0.1).length >
      0,
  );
  assert.equal(base.entities.find((e) => e.id === "leave-food")?.y, 8.2);
});

test("restaurant furnishings contact the physical wall without blocking circulation", () => {
  const w = restaurantInterior(worldById.get("restaurant")!);
  const f = w.navigation!.footprints;
  for (const id of ["place-setting", "pickup-tray"])
    assert.ok(Math.abs(f[id]!.left) < 1e-5, id);
  for (const id of [
    "hot-food-display",
    "rice-board",
    "bill-tray",
    "tea-cart",
    "tea-cups",
    "table-service",
  ])
    assert.ok(Math.abs(f[id]!.top) < 1e-5, id);
  for (const id of ["menu", "flavor-board", "dietary-card"]) {
    assert.equal(restaurantFixtureHeight(id), 30);
    assert.equal(f[id], undefined);
  }
  for (const id of ["restaurant-seat-1", "restaurant-seat-2"]) {
    const chair = w.entities.find((e) => e.id === id)!;
    assert.ok(!canStand(w, chair), id);
  }
  for (let y = 2; y <= 9.5; y += 0.25)
    assert.ok(canStand(w, { x: 5.85, y }), y.toString());
});

test("restaurant recoveries preserve saved positions that are valid only on the active floor", () => {
  const w = worldById.get("restaurant")!,
    layer = restaurantInterior(w);
  const old = { x: 0.55, y: 0.55 },
    current = { x: 3.85, y: 3.85 };
  assert.ok(canStand(w, old));
  assert.ok(!canStand(layer, old));
  assert.ok(!canStand(w, current));
  assert.ok(canStand(layer, current));
  assert.deepEqual(browserSavePosition(w, current, ""), current);
  assert.deepEqual(
    browserSavePosition(w, current, "?restaurant=legacy"),
    w.spawn,
  );
  assert.ok(canStand(layer, browserSavePosition(w, old, "")!));
  assert.equal(browserSavePosition(w, { x: 50, y: 50 }, ""), null);
});

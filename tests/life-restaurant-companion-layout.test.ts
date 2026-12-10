import assert from "node:assert/strict";
import test from "node:test";
import {
  lifeRestaurantCompanionSeat as seat,
  withLifeRestaurantCompanionSeat,
} from "../apps/web/src/life-restaurant-companion-layout.ts";
import { restaurantFurniture } from "../apps/web/src/restaurant-furniture.ts";
import {
  restaurantArrival,
  restaurantInterior,
} from "../apps/web/src/restaurant-interior.ts";
import {
  pilotSeatApproach,
  pilotSeatIds,
} from "../apps/web/src/restaurant-seat.ts";
import { worldById } from "../packages/core/content.ts";
import {
  canStand,
  distance,
  route,
  type Point,
  type World,
} from "../packages/core/world.ts";

const restaurant = worldById.get("restaurant")!;
const guestArrival = restaurantArrival("hutong", "dine", "restaurant", "")!;
const layered = restaurantInterior(restaurant, true);

function assertWalk(world: World, from: Point, to: Point) {
  assert.ok(canStand(world, from));
  assert.ok(canStand(world, to));
  const path = route(world, from, to, 0.11);
  assert.ok(distance(path.at(-1) ?? from, to) <= 0.12);
  let start = from;
  for (const end of path) {
    for (let part = 1; part <= 8; part++) {
      const x = start.x + ((end.x - start.x) * part) / 8;
      const y = start.y + ((end.y - start.y) * part) / 8;
      assert.ok(canStand(world, { x, y }), `Blocked at ${x},${y}`);
    }
    start = end;
  }
}

test("guest chair sits physically opposite table 1, never on top of the table or serving path", () => {
  const layout = withLifeRestaurantCompanionSeat(layered);
  assert.ok(layout?.navigation);
  const fixture = layout.entities.find(({ id }) => id === seat.id)!;
  assert.equal(fixture.kind, "building");
  assert.equal(fixture.label, undefined);
  const playerChair = layered.entities.find(
    ({ id }) => id === seat.playerSeatId,
  )!;
  const table = layered.entities.find(({ id }) => id === seat.tableId)!;
  assert.deepEqual([playerChair.x, table.x, fixture.x], [3.2, 3.2, 3.2]);
  assert.ok(playerChair.y < table.y && table.y < fixture.y);
  assert.deepEqual(seat.facing, { x: 0, y: -1 });
  const footprint = layout.navigation.footprints[seat.id];
  const tableFootprint = layout.navigation.footprints[seat.tableId];
  const artSize = restaurantFurniture.size(seat.artId)!;
  assert.ok(footprint.top > tableFootprint.bottom);
  assert.equal(footprint.left, fixture.x - artSize.halfX);
  assert.equal(footprint.bottom, fixture.y + artSize.halfY);
  assert.equal(canStand(layout, seat.point), false);
  assert.equal(canStand(layout, seat.approach), true);
  assertWalk(layout, guestArrival, seat.approach);
});

test("preserves both player seats, Gao, exit, NPC count, old footprint set and original world", () => {
  const snapshot = JSON.stringify(layered);
  const baseSnapshot = JSON.stringify(restaurant);
  const layout = withLifeRestaurantCompanionSeat(layered);
  assert.ok(layout?.navigation);
  assert.deepEqual(layout.entities.slice(0, -1), layered.entities);
  assert.deepEqual(
    layout.entities.filter(({ kind }) => kind === "npc"),
    layered.entities.filter(({ kind }) => kind === "npc"),
  );
  assert.deepEqual(
    {
      ...layered.navigation!.footprints,
      [seat.id]: layout.navigation.footprints[seat.id],
    },
    layout.navigation.footprints,
  );
  assert.deepEqual(layout.navigation.walkable, layered.navigation!.walkable);
  const exit = layout.navigation.approaches["leave-food"];
  assert.deepEqual(
    layout.entities.find(({ id }) => id === "leave-food"),
    layered.entities.find(({ id }) => id === "leave-food"),
  );
  for (const id of pilotSeatIds) {
    const old = pilotSeatApproach(layered, id);
    assert.ok(old);
    assert.deepEqual(pilotSeatApproach(layout, id), old);
    assertWalk(layout, guestArrival, old);
    assertWalk(layout, old, exit);
  }
  assertWalk(layout, guestArrival, layout.navigation.approaches.gao);
  assertWalk(layout, seat.approach, exit);
  assert.equal(JSON.stringify(layered), snapshot);
  assert.equal(JSON.stringify(restaurant), baseSnapshot);
});

test("legacy and non-restaurant routes never receive the companion reservation", () => {
  assert.equal(withLifeRestaurantCompanionSeat(restaurant), undefined);
  assert.equal(
    withLifeRestaurantCompanionSeat(worldById.get("hutong")!),
    undefined,
  );
  const layout = withLifeRestaurantCompanionSeat(layered);
  assert.ok(layout);
  assert.equal(withLifeRestaurantCompanionSeat(layout), undefined);
  const conflict = {
    ...layered,
    navigation: {
      ...layered.navigation!,
      footprints: {
        ...layered.navigation!.footprints,
        table1: { left: 2.2, right: 4.3, top: 4.1, bottom: 5.95 },
      },
    },
  };
  assert.equal(withLifeRestaurantCompanionSeat(conflict), undefined);
});

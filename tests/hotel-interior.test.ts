import { deepEqual, equal, ok } from "node:assert/strict";
import { test } from "node:test";
import {
  hotelArrival,
  hotelInterior,
  hotelFixtureHeight,
  hotelProp,
  hotelThreshold,
  usesLayeredHotel,
} from "../apps/web/src/hotel-interior.ts";
import { browserSavePosition } from "../apps/web/src/save.ts";
import { inventoryFromProfile } from "../packages/core/inventory.ts";
import { fresh, readProfile } from "../packages/core/profile.ts";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, route } from "../packages/core/world.ts";

test("the default hotel lobby preserves IDs and routes around reception to every labeled target", () => {
  const preview = "";
  const base = worldById.get("hotel")!,
    hotel = hotelInterior(base),
    street = worldById.get("dongcheng")!;
  deepEqual(
    hotel.entities.slice(0, base.entities.length).map((e) => e.id),
    base.entities.map((e) => e.id),
  );
  equal(base.entities.find((e) => e.id === "leave-lobby")?.y, 8);
  equal(usesLayeredHotel("hotel", "?hotel=legacy"), false);
  equal(usesLayeredHotel("hotel", "?interior=restaurant"), true);
  equal(usesLayeredHotel("hotel", preview), true);
  equal(
    hotelArrival("dongcheng", "to-hotel", "hotel", "?hotel=legacy"),
    undefined,
  );
  const landing = hotelArrival("dongcheng", "to-hotel", "hotel", preview)!;
  ok(canStand(hotel, landing));
  ok(
    canStand(
      { ...street, entities: street.entities.filter((e) => e.label) },
      hotelArrival("hotel", "leave-lobby", "dongcheng", preview)!,
    ),
  );
  ok(!canStand(hotel, hotel.entities.find((e) => e.id === "front-desk")!));
  for (const entity of hotel.entities.filter((e) => e.label)) {
    if (entity.kind === "object") ok(hotelProp(entity.id), entity.id);
    const target = hotel.navigation!.approaches[entity.id];
    ok(target, entity.id);
    ok(
      distance(route(hotel, landing, target, 0.1).at(-1) ?? landing, target) <
        0.18,
      entity.id,
    );
  }
  equal(hotelProp("floor-directory")?.key, "hotel-elevator");
  equal(hotelProp("lobby-seats")?.key, "hotel-sofa");
  ok(
    !canStand(hotel, hotel.entities.find((e) => e.id === "hotel-chair-west")!),
  );
  ok(canStand(hotel, { x: hotelThreshold.x, y: 10.55 }));
  ok(!canStand(hotel, { x: hotelThreshold.right + 0.5, y: 10.55 }));
});

test("the lift and service furniture stay at the perimeter of the central aisle", () => {
  const lobby = hotelInterior(worldById.get("hotel")!);
  const entity = (id: string) => lobby.entities.find((item) => item.id === id)!;
  ok(entity("floor-directory").x < 1);
  equal(entity("wang").kind, "npc");
  equal(hotelFixtureHeight("wang"), 34);
  const f = lobby.navigation!.footprints;
  for (const id of [
    "front-desk",
    "counter",
    "room-supplies",
    "washroom-display",
    "linen-cart",
  ])
    ok(Math.abs(f[id]!.top) < 0.001, id);
  for (const id of ["lobby-seats", "hotel-chair-west"])
    ok(Math.abs(f[id]!.left) < 0.001, id);
  ok(entity("lobby-seats").x < entity("hotel-coffee-table").x);
  ok(entity("hotel-chair-west").x < entity("hotel-coffee-table").x);
  equal(hotelProp("leaf")?.key, "hotel-lobby-planter");

  for (const id of [
    "room-assistance",
    "stay-service-card",
    "guest-services",
    "service-phone",
    "maintenance-desk",
  ]) {
    ok(entity(id).x > 10, id);
    ok(!canStand(lobby, entity(id)), id);
  }
  for (let y = 3.5; y <= 9.5; y += 0.25) {
    ok(canStand(lobby, { x: 4.55, y }), "central aisle blocked at y=" + y);
  }
});

test("hotel migration preserves profile and quest references for old and new local coordinates", () => {
  const world = worldById.get("hotel")!;
  const lobby = hotelInterior(world);
  const profile = {
    ...fresh("hotel"),
    name: "An Nhiên",
    visited: ["hotel", "dongcheng"],
    interactions: ["wang", "lobby-seats"],
    journey: { wallet: 321, passport: true as const, bag: true as const },
  };
  const oldOnly = { x: 6, y: 0.6 };
  const newOnly = { x: 6.1, y: 5.55 };
  ok(canStand(world, oldOnly));
  ok(!canStand(lobby, oldOnly));
  ok(!canStand(world, newOnly));
  ok(canStand(lobby, newOnly));

  const restoreLocal = (position: { x: number; y: number }, query = "") =>
    readProfile({ ...profile, position }, (w, p) =>
      browserSavePosition(w, p, query),
    );
  const old = restoreLocal(oldOnly);
  ok(old);
  ok(canStand(lobby, old.position));
  deepEqual(old.interactions, profile.interactions);
  deepEqual(old.visited, profile.visited);
  equal(old.name, profile.name);
  deepEqual(restoreLocal(newOnly)?.position, newOnly);
  deepEqual(restoreLocal(newOnly, "?hotel=legacy")?.position, world.spawn);
  equal(restoreLocal({ x: -5000, y: 5.5 }), null);
  const inventory = inventoryFromProfile(
    { ...profile, position: newOnly },
    "beijing",
    (w, p) => browserSavePosition(w, p, ""),
  );
  equal(inventory?.fen, 32100);
  equal(
    readProfile({ ...profile, position: newOnly }),
    null,
    "shared/Worker validation is unchanged",
  );
});

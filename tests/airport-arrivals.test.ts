import { browserSavePosition } from "../apps/web/src/save.ts";
import { deepEqual, equal, ok } from "node:assert/strict";
import { test } from "node:test";
import {
  airportArrivals,
  airportFurniture,
  usesLayeredAirport,
} from "../apps/web/src/airport-arrivals.ts";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, route } from "../packages/core/world.ts";

test("the default airport preserves three NPCs, all named learning targets and both onward routes", () => {
  const base = worldById.get("pek-arrivals")!;
  const world = airportArrivals(base);
  equal(usesLayeredAirport(base.id, ""), true);
  equal(usesLayeredAirport(base.id, "?airport=legacy"), false);
  equal(usesLayeredAirport("dongzhimen", "?airport=layered"), false);
  equal(usesLayeredAirport(base.id, "?airport=layered"), true);
  deepEqual(world.spawn, base.spawn);
  const identity = ({
    id,
    label,
    kind,
    target,
  }: (typeof base.entities)[number]) => ({ id, label, kind, target });
  deepEqual(
    world.entities.slice(0, base.entities.length).map(identity),
    base.entities.map(identity),
  );
  deepEqual(
    world.entities
      .filter((e) => e.kind === "portal")
      .map((e) => [e.id, e.target]),
    [
      ["express-gate", "dongzhimen"],
      ["taxi", "dongcheng"],
    ],
  );
  for (const e of world.entities.filter((e) => e.label)) {
    if (e.kind !== "npc") ok(airportFurniture.size(e.id), e.id);
    const target = world.navigation!.approaches[e.id];
    ok(target && canStand(world, target), e.id);
    ok(
      distance(
        route(world, world.spawn, target, 0.1).at(-1) ?? world.spawn,
        target,
      ) < 0.18,
      e.id,
    );
  }
});

test("reclaim hardware is solid while the central concourse and both thresholds stay open", () => {
  const world = airportArrivals(worldById.get("pek-arrivals")!);
  for (const id of [
    "carousel",
    "reclaim-belt-2",
    "check-in-counter",
    "airline-help",
    "bag-help",
    "trolley-parking-1",
    "trolley-parking-2",
  ]) {
    const p = world.entities.find((e) => e.id === id)!;
    ok(world.navigation!.footprints[id], id);
    ok(!canStand(world, p), id);
  }
  for (let y = 0.64; y <= 10.8; y += 0.27)
    ok(canStand(world, { x: 8.04, y }), "aisle at " + y);
  for (const id of ["express-gate", "taxi"]) {
    const p = world.entities.find((e) => e.id === id)!;
    ok(canStand(world, p), id);
  }
});

test("the clear airport aisle includes the old check-in footprint", () => {
  const base = worldById.get("pek-arrivals")!;
  const position = { x: 8.04, y: 5.6 };
  equal(canStand(base, position), false);
  equal(canStand(airportArrivals(base), position), true);
});

test("airport default preserves new-only positions, recovers old blocked spots and rejects corrupt data", () => {
  const base = worldById.get("pek-arrivals")!;
  const layout = airportArrivals(base);
  const newOnly = { x: 8.04, y: 5.6 };
  const legacyOnly = { x: 4.13, y: 2.6 };
  equal(canStand(base, legacyOnly), true);
  equal(canStand(layout, legacyOnly), false);
  deepEqual(browserSavePosition(base, newOnly, ""), newOnly);
  deepEqual(browserSavePosition(base, newOnly, "?airport=layered"), newOnly);
  deepEqual(
    browserSavePosition(base, legacyOnly, "?airport=legacy"),
    legacyOnly,
  );
  deepEqual(browserSavePosition(base, newOnly, "?airport=legacy"), base.spawn);
  const recovered = browserSavePosition(base, legacyOnly, "")!;
  ok(canStand(layout, recovered));
  ok(distance(recovered, legacyOnly) < 1.5);
  equal(browserSavePosition(base, { x: 99, y: 0 }, ""), null);
});

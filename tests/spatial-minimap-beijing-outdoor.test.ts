import assert from "node:assert/strict";
import { test } from "node:test";
import { beihaiPark } from "../apps/web/src/beihai-park.ts";
import { dongchengStreet } from "../apps/web/src/dongcheng-street.ts";
import { hutongLane } from "../apps/web/src/hutong-lane.ts";
import { palaceCourtyard } from "../apps/web/src/palace-courtyard.ts";
import { sceneLayout } from "../apps/web/src/scene-layout.ts";
import { spatialInteriorMiniMapModel } from "../apps/web/src/spatial-interior-minimap.ts";
import { selectBeijingOutdoorMiniMapWorld } from "../apps/web/src/spatial-minimap-beijing-outdoor.ts";
import { worldById, worlds } from "../packages/core/content.ts";
import {
  canStand,
  distance,
  route,
  type NavigationRect,
  type Point,
} from "../packages/core/world.ts";

const fixtures = [
  ["dongcheng", dongchengStreet],
  ["hutong", hutongLane],
  ["beihai", beihaiPark],
  ["palace", palaceCourtyard],
] as const;

const contains = ({ x, y }: Point, rect: NavigationRect) =>
  x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;

test("the four enabled outdoor maps match the exact default and legacy renderer decisions", () => {
  for (const [id, layout] of fixtures) {
    const base = worldById.get(id)!;
    const expected = layout(base);
    for (const query of ["", "?reducedMotion=1", "?" + id + "=layered"]) {
      assert.equal(sceneLayout(id, query).layered, true);
      assert.deepEqual(selectBeijingOutdoorMiniMapWorld(base, query), expected);
    }
    for (const query of [
      "?" + id + "=legacy",
      "?ui=modern&" + id + "=legacy",
    ]) {
      assert.equal(sceneLayout(id, query).layered, false);
      assert.equal(selectBeijingOutdoorMiniMapWorld(base, query), undefined);
    }
    assert.equal(base.navigation, undefined, "keep authored world immutable");
  }
  assert.equal(
    worlds.filter(
      (world) => selectBeijingOutdoorMiniMapWorld(world, "") !== undefined,
    ).length,
    fixtures.length,
  );
});

test("the outdoor minimap preserves physical footprints, entrances, and selected objective", () => {
  for (const [id] of fixtures) {
    const base = worldById.get(id)!;
    const world = selectBeijingOutdoorMiniMapWorld(base, "")!;
    const npc = world.entities.find((entity) => entity.kind === "npc")!;
    const map = spatialInteriorMiniMapModel(world, npc.id)!;
    assert.equal(map.walkable, world.navigation!.walkable);
    assert.deepEqual(
      map.footprints,
      Object.entries(world.navigation!.footprints).map(([id, bounds]) => ({
        id,
        bounds,
      })),
    );
    assert.deepEqual(
      map.portals,
      world.entities
        .filter((e) => e.kind === "portal")
        .map(({ id, x, y }) => ({ id, x, y })),
    );
    assert.deepEqual(
      map.portals.map(({ id }) => id),
      base.entities.filter((e) => e.kind === "portal").map(({ id }) => id),
    );
    assert.deepEqual(map.objective, { id: npc.id, x: npc.x, y: npc.y });
  }
});

test("Beihai keeps both shores and the real bridge without colouring the lake as a walkway", () => {
  const park = selectBeijingOutdoorMiniMapWorld(worldById.get("beihai")!, "")!;
  const model = spatialInteriorMiniMapModel(park)!;
  const bridge = { x: 8.85, y: 5.5 };
  const landing = { x: 8.85, y: 4.36 };
  for (const point of [park.spawn, bridge, landing]) {
    assert.ok(model.walkable.some((rect) => contains(point, rect)));
    assert.ok(canStand(park, point));
  }
  for (const point of [
    { x: 5.8, y: 5.6 },
    { x: 11, y: 5.5 },
  ]) {
    assert.ok(!model.walkable.some((rect) => contains(point, rect)));
    assert.ok(!canStand(park, point));
  }
  assert.ok(model.footprints.some(({ id }) => id === "bridge-left-rail"));
  assert.ok(model.footprints.some(({ id }) => id === "bridge-right-rail"));
  const walk = route(park, park.spawn, landing, 0.11);
  assert.ok(walk.length);
  assert.equal(distance(walk.at(-1)!, landing), 0);
  assert.ok(walk.every((point) => canStand(park, point)));
  assert.ok(
    walk.some(({ x, y }) => x >= 8.07 && x <= 9.6 && y > 4.45 && y < 6.68),
  );
});

test("city crossing and palace forecourt are represented without opening roads or building footprints", () => {
  const city = selectBeijingOutdoorMiniMapWorld(
    worldById.get("dongcheng")!,
    "",
  )!;
  const cityPlan = spatialInteriorMiniMapModel(city)!;
  assert.ok(cityPlan.walkable.some((r) => contains({ x: 8.5, y: 7.5 }, r)));
  assert.ok(!cityPlan.walkable.some((r) => contains({ x: 3, y: 7.5 }, r)));
  for (const [worldId, footprintId] of [
    ["dongcheng", "tower"],
    ["hutong", "hutong-home"],
    ["palace", "court-hall-west"],
  ]) {
    const world = selectBeijingOutdoorMiniMapWorld(
      worldById.get(worldId)!,
      "",
    )!;
    const model = spatialInteriorMiniMapModel(world)!;
    const named = world.entities.find((e) => e.id === footprintId)!;
    const footprint = model.footprints.find((f) => f.id === footprintId)!;
    assert.ok(contains(named, footprint.bounds));
    assert.ok(!canStand(world, named));
  }
  const palace = selectBeijingOutdoorMiniMapWorld(
    worldById.get("palace")!,
    "",
  )!;
  const map = spatialInteriorMiniMapModel(palace)!;
  assert.ok(map.walkable.some((r) => contains({ x: 7.9, y: 3.1 }, r)));
  assert.ok(!map.walkable.some((r) => contains({ x: 4.5, y: 3.1 }, r)));
});

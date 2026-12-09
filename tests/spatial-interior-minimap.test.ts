import assert from "node:assert/strict";
import { test } from "node:test";
import { hotelGuestRoom } from "../apps/web/src/hotel-guest-room.ts";
import { hotelInterior } from "../apps/web/src/hotel-interior.ts";
import {
  selectSpatialInteriorMiniMapWorld,
  spatialInteriorMarkerTransform,
  spatialInteriorMiniMapModel,
} from "../apps/web/src/spatial-interior-minimap.ts";
import { stationPlatform } from "../apps/web/src/station-platform.ts";
import {
  stationTrainIds,
  stationTrainVestibule,
  withStationTrainBoarding,
} from "../apps/web/src/station-train-vestibule.ts";
import { worldById } from "../packages/core/content.ts";
import type { Entity, NavigationRect, Point } from "../packages/core/world.ts";

const lobby = hotelInterior(worldById.get("hotel")!);
const room = hotelGuestRoom(worldById.get("hotel-guest-room")!);
const platform = withStationTrainBoarding(
  stationPlatform(worldById.get("dongzhimen")!),
);
const vestibule = stationTrainVestibule(worldById.get(stationTrainIds.room)!);

const inside = (point: Point, r: NavigationRect) =>
  point.x >= r.left &&
  point.x <= r.right &&
  point.y >= r.top &&
  point.y <= r.bottom;

test("hotel lobby and guest-room use each authoritative floor region and real doorway", () => {
  for (const world of [lobby, room]) {
    const model = spatialInteriorMiniMapModel(world)!;
    assert.deepEqual(
      [model.id, model.width, model.height],
      [world.id, world.width, world.height],
    );
    assert.equal(model.walkable, world.navigation!.walkable);
    assert.deepEqual(
      model.footprints.map(({ id, bounds }) => [id, bounds]),
      Object.entries(world.navigation!.footprints),
    );
    for (const portal of model.portals) {
      const matched = world.entities.find((e) => e.id === portal.id)!;
      assert.deepEqual(portal, { id: matched.id, x: matched.x, y: matched.y });
    }
  }
  assert.deepEqual(
    spatialInteriorMiniMapModel(lobby)!.portals.map((e) => e.id),
    ["leave-lobby", "to-guest-room"],
  );
  const map = spatialInteriorMiniMapModel(room)!;
  assert.deepEqual(map.portals, [{ id: "leave-guest-room", x: 4.8, y: 8.05 }]);
  assert.ok(map.footprints.some(({ id }) => id === "guest-room-bath-screen"));
  assert.ok(!map.walkable.some((rect) => inside({ x: 1, y: 8.4 }, rect)));
  assert.ok(map.walkable.some((rect) => inside({ x: 4.8, y: 8.4 }, rect)));
});

test("the platform minimap shows only the boarding-side platform, not the rail bed", () => {
  const map = spatialInteriorMiniMapModel(platform, "he")!;
  const train = platform.entities.find((e) => e.id === "train")!;
  assert.ok(!map.walkable.some((rect) => inside(train, rect)));
  assert.ok(!map.walkable.some((rect) => inside({ x: 8, y: 3.3 }, rect)));
  assert.ok(map.walkable.some((rect) => inside({ x: 8, y: 3.45 }, rect)));
  assert.ok(map.footprints.some(({ id }) => id === "card-gate"));
  assert.deepEqual(
    map.portals.map((e) => e.id),
    ["back-airport", "east-street", "station-train-board"],
  );
  assert.deepEqual(map.npcs, [{ id: "he", x: 10, y: 6.23 }]);
  assert.deepEqual(map.objective, map.npcs[0]);
});

test("ordinary learning objects remain unmarked unless the caller selects a visible objective", () => {
  const dynamic = [
    { id: "he", kind: "npc", label: "Duplicate", x: 1, y: 1 },
    { id: "visible-staff", kind: "npc", label: "Nhân viên", x: 3, y: 5 },
    { id: "visible-bag", kind: "object", label: "Túi xách", x: 6, y: 6.5 },
  ] as const satisfies readonly Entity[];
  const hidden = spatialInteriorMiniMapModel(platform, "hidden-bag", dynamic)!;
  assert.equal(hidden.objective, undefined);
  assert.deepEqual(hidden.npcs, [
    { id: "he", x: 10, y: 6.23 },
    { id: "visible-staff", x: 3, y: 5 },
  ]);
  assert.ok(!JSON.stringify(hidden).includes("visible-bag"));
  assert.deepEqual(
    spatialInteriorMiniMapModel(platform, "visible-bag", dynamic)!.objective,
    { id: "visible-bag", x: 6, y: 6.5 },
  );
  assert.deepEqual(
    spatialInteriorMiniMapModel(room, "guest-room-bed")!.objective,
    { id: "guest-room-bed", x: 1.7, y: 1.55 },
  );
});

test("a legacy or geometry-free map does not fabricate a navigable minimap", () => {
  assert.equal(spatialInteriorMiniMapModel(worldById.get("hotel")!), undefined);
  assert.equal(
    spatialInteriorMiniMapModel(worldById.get("dongzhimen")!),
    undefined,
  );
  assert.equal(
    spatialInteriorMarkerTransform({ x: 4.8, y: 7.45 }),
    "translate(4.800 7.450)",
  );
});

test("only the four intended active renderers get a physical minimap", () => {
  for (const world of [lobby, room, platform, vestibule]) {
    const base = worldById.get(world.id)!;
    assert.deepEqual(selectSpatialInteriorMiniMapWorld(base, ""), world);
  }
  assert.equal(
    selectSpatialInteriorMiniMapWorld(worldById.get("hotel")!, "?hotel=legacy"),
    undefined,
  );
  assert.equal(
    selectSpatialInteriorMiniMapWorld(
      worldById.get("dongzhimen")!,
      "?station=legacy",
    ),
    undefined,
  );
  assert.equal(
    selectSpatialInteriorMiniMapWorld(worldById.get("market")!, ""),
    undefined,
  );
  assert.equal(
    selectSpatialInteriorMiniMapWorld(worldById.get("london-tube")!, ""),
    undefined,
  );
});

test("vestibule minimap shows its one return door and no walkable exterior", () => {
  const map = spatialInteriorMiniMapModel(vestibule)!;
  assert.deepEqual(
    map.portals.map(({ id }) => id),
    [stationTrainIds.exit],
  );
  assert.ok(map.footprints.some(({ id }) => id === stationTrainIds.gate));
  assert.ok(!map.walkable.some((rect) => inside({ x: 1, y: 1 }, rect)));
  assert.ok(map.walkable.some((rect) => inside(vestibule.spawn, rect)));
});

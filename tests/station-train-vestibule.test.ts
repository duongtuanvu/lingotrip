import { objectHint } from "../packages/core/object-hints.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { worldById } from "../packages/core/content.ts";
import authored from "../content/worlds/beijing/dongzhimen-train-vestibule.json" with { type: "json" };
import {
  canStand,
  distance,
  loadWorld,
  validateWorlds,
  route,
  type Point,
  type World,
} from "../packages/core/world.ts";
import { stationPlatform } from "../apps/web/src/station-platform.ts";
import {
  stationTrainArrival,
  stationTrainFurniture,
  stationTrainIds as ids,
  stationTrainVestibule,
  withStationTrainBoarding,
} from "../apps/web/src/station-train-vestibule.ts";

const base = worldById.get(ids.platform)!;
const authoredRoom = loadWorld(authored);
function reaches(world: World, from: Point, to: Point) {
  const path = route(world, from, to, 0.11);
  assert(path.length && distance(path.at(-1)!, to) <= 0.18);
  assert(path.every((point) => canStand(world, point)));
}

test("layered boarding preserves legacy IDs, portals, lessons and track exclusion", () => {
  const original = stationPlatform(base);
  const changed = withStationTrainBoarding(original);
  assert.notEqual(changed, original);
  assert.equal(withStationTrainBoarding(base), base);
  assert.equal(withStationTrainBoarding(changed), changed);
  assert.deepEqual(changed.entities.slice(0, -1), original.entities);
  assert.deepEqual(changed.navigation?.walkable, original.navigation?.walkable);
  assert.deepEqual(
    changed.navigation?.footprints,
    original.navigation?.footprints,
  );
  for (const entity of original.entities) {
    assert.deepEqual(
      changed.navigation?.approaches[entity.id],
      original.navigation?.approaches[entity.id],
    );
  }
  const door = changed.entities.at(-1)!;
  assert.equal(door.id, ids.board);
  assert.equal(door.kind, "portal");
  assert.equal(door.target, ids.room);
  assert(stationTrainFurniture.size(ids.board));
  assert.equal(canStand(changed, door), false);
  for (let x = 0.5; x < changed.width; x += 0.5) {
    for (const y of [1.76, 2.4, 2.9, 3.2])
      assert.equal(canStand(changed, { x, y }), false);
  }
  const approach = changed.navigation!.approaches[ids.board];
  reaches(changed, changed.spawn, approach);
  assert(
    distance(door, approach) < 1.28,
    "compatible with existing scene arrival radius",
  );
});

test("the compact train vestibule has reachable exit, signage and gate but no trackward exit", () => {
  const interior = stationTrainVestibule(authoredRoom);
  assert.equal(interior.tiles.length, interior.width * interior.height);
  assert(canStand(interior, interior.spawn));
  assert.deepEqual(
    interior.entities
      .filter((e) => e.kind === "portal")
      .map((e) => [e.id, e.target]),
    [[ids.exit, ids.platform]],
  );
  for (const id of [ids.exit, ids.transfer, ids.gate]) {
    const object = interior.entities.find((e) => e.id === id)!;
    const point = interior.navigation!.approaches[id];
    reaches(interior, interior.spawn, point);
    assert(distance(object, point) < 1.28);
    assert(stationTrainFurniture.size(id));
  }
  for (let x = 1.55; x < 5.5; x += 0.1)
    assert(!canStand(interior, { x, y: 1.32 }));
  assert(!canStand(interior, { x: 1.2, y: 2.4 }));
  assert(!canStand(interior, { x: 5.85, y: 2.4 }));
});

test("only the bilateral boarding links provide safe arrival points", () => {
  const platform = withStationTrainBoarding(stationPlatform(base));
  const interior = stationTrainVestibule(authoredRoom);
  const inside = stationTrainArrival(ids.platform, ids.board, interior);
  const outside = stationTrainArrival(ids.room, ids.exit, platform);
  assert.deepEqual(inside, interior.spawn);
  assert(outside && canStand(platform, outside));
  reaches(platform, outside, platform.navigation!.approaches[ids.board]);
  assert.equal(
    stationTrainArrival(
      ids.platform,
      "back-airport",
      worldById.get("pek-arrivals")!,
    ),
    undefined,
  );
  assert.equal(
    stationTrainArrival(
      ids.platform,
      "east-street",
      worldById.get("dongcheng")!,
    ),
    undefined,
  );
  assert.equal(
    stationTrainArrival(ids.room, ids.exit, worldById.get("pek-arrivals")!),
    undefined,
  );
  assert.equal(
    stationTrainArrival(ids.platform, ids.exit, interior),
    undefined,
  );
});

test("authored room loads into the core world registry without browser-renderer imports", () => {
  assert.deepEqual(
    [authoredRoom.width, authoredRoom.height, authoredRoom.spawn],
    [7, 6, { x: 3.5, y: 4.42 }],
  );
  assert.equal(authoredRoom.id, ids.room);
  assert.deepEqual(worldById.get(ids.room), authoredRoom);
  assert.equal(authoredRoom.navigation, undefined);
  assert.doesNotThrow(() => validateWorlds([...worldById.values()]));
  const room = stationTrainVestibule(authoredRoom);
  assert.deepEqual(room.entities, authoredRoom.entities);
  for (const id of [ids.gate, ids.transfer]) {
    const clue = room.entities.find((entity) => entity.id === id);
    assert.equal(clue?.kind, "object");
    assert.match(objectHint(room.id, id) ?? "", /[.!?]$/);
  }
  assert.equal(stationTrainVestibule(base), base);
});

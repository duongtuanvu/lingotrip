import assert from "node:assert/strict";
import test from "node:test";
import { londonCafeInterior } from "../apps/web/src/london-cafe-interior.ts";
import { londonTubePlatform } from "../apps/web/src/london-tube-platform.ts";
import { spatialInteriorMiniMapModel } from "../apps/web/src/spatial-interior-minimap.ts";
import { selectLondonTutorialMiniMapWorld } from "../apps/web/src/spatial-minimap-london-tutorial.ts";
import { tutorialCourtyard } from "../apps/web/src/tutorial-courtyard.ts";
import { tutorialStation } from "../apps/web/src/tutorial-station.ts";
import { worldById } from "../packages/core/content.ts";
import type { Point } from "../packages/core/world.ts";

const source = (id: string) => worldById.get(id)!;
const selected = (id: string) =>
  selectLondonTutorialMiniMapWorld(source(id), "")!;
const fixtures = [
  ["london-tube", "londonTube", londonTubePlatform],
  ["london-cafe", "londonCafe", londonCafeInterior],
  ["courtyard", "tutorial", tutorialCourtyard],
  ["station", "tutorialStation", tutorialStation],
] as const;

test("only active London and tutorial layouts select the renderer's exact geometry", () => {
  for (const [id, flag, adapt] of fixtures) {
    const base = source(id);
    const snapshot = structuredClone(base);
    const world = selected(id);
    assert.deepEqual(world, adapt(base));
    assert.deepEqual(base, snapshot);
    assert.equal(
      selectLondonTutorialMiniMapWorld(base, "?" + flag + "=legacy"),
      undefined,
    );
    assert.deepEqual(
      selectLondonTutorialMiniMapWorld(base, "?" + flag + "=layered"),
      world,
    );
    const model = spatialInteriorMiniMapModel(world)!;
    assert.equal(model.walkable, world.navigation!.walkable);
    assert.deepEqual(
      model.footprints.map(({ id, bounds }) => [id, bounds]),
      Object.entries(world.navigation!.footprints),
    );
  }
  for (const id of ["dongzhimen", "hotel", "market", "pek-arrivals"]) {
    assert.equal(selectLondonTutorialMiniMapWorld(source(id), ""), undefined);
  }
});

const onFloor = (id: string, { x, y }: Point) =>
  spatialInteriorMiniMapModel(selected(id))!.walkable.some(
    ({ left, top, right, bottom }) =>
      x >= left && x <= right && y >= top && y <= bottom,
  );

test("tube tracks and tutorial pond stay outside walkable floor", () => {
  const tube = selected("london-tube");
  for (const id of ["tube-car-west", "tube-car-east"]) {
    assert.ok(!onFloor(tube.id, tube.entities.find((e) => e.id === id)!));
  }
  assert.ok(!onFloor(tube.id, { x: 8, y: 3.44 }));
  assert.ok(onFloor(tube.id, { x: 8, y: 3.45 }));
  const yard = selected("courtyard");
  assert.ok(!onFloor(yard.id, yard.entities.find((e) => e.id === "pond")!));
  assert.ok(onFloor(yard.id, yard.spawn));
  assert.ok(!onFloor("station", { x: 6.7, y: 0.76 }));
  assert.ok(onFloor("station", { x: 6.7, y: 2 }));
  assert.ok(onFloor("london-cafe", { x: 2.7, y: 10.64 }));
  assert.ok(!onFloor("london-cafe", { x: 6.7, y: 10.64 }));
});

test("minimap markers retain the actual portal and NPC locations for each journey", () => {
  const routes = [
    ["london-tube", [["to-cafe", "london-cafe"]], "ellie"],
    ["london-cafe", [["back-tube", "london-tube"]], "sam"],
    ["courtyard", [["station-door", "station"]], "lan"],
    [
      "station",
      [
        ["exit", "courtyard"],
        ["beijing-departure", "pek-arrivals"],
      ],
      "host",
    ],
  ] as const;
  for (const [id, route, npc] of routes) {
    const world = selected(id);
    const model = spatialInteriorMiniMapModel(world, npc)!;
    assert.deepEqual(
      model.portals,
      route.map(([portal, target]) => {
        const entity = world.entities.find((entry) => entry.id === portal)!;
        assert.equal(entity.target, target);
        return { id: portal, x: entity.x, y: entity.y };
      }),
    );
    const { x, y } = world.entities.find(({ id }) => id === npc)!;
    assert.deepEqual(model.npcs, [{ id: npc, x, y }]);
    assert.deepEqual(model.objective, model.npcs[0]);
  }
});

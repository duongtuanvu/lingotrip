import assert from "node:assert/strict";
import test from "node:test";
import {
  factoryCartonLabels,
  factoryCartonPlacements,
  factoryFurniture,
  factoryLayout,
} from "../apps/web/src/life-factory-layout.ts";
import { factoryQualityTargets } from "../packages/core/life-factory-quality.ts";
import {
  lifeFactory,
  lifeFactoryWorld,
} from "../packages/core/life-factory-world.ts";
import {
  canStand,
  distance,
  route,
  type Point,
} from "../packages/core/world.ts";
const layout = factoryLayout(lifeFactoryWorld);
function checkRoute(start: Point, end: Point) {
  assert(canStand(layout, start));
  assert(canStand(layout, end));
  const path = route(layout, start, end, 0.11);
  assert(
    distance(path.at(-1) ?? start, end) < 0.12,
    JSON.stringify({ start, end }),
  );
  let from = start;
  for (const to of path) {
    const steps = Math.ceil(distance(from, to) / 0.025);
    for (let i = 1; i <= steps; i++) {
      const p = {
        x: from.x + ((to.x - from.x) * i) / steps,
        y: from.y + ((to.y - from.y) * i) / steps,
      };
      assert(canStand(layout, p), JSON.stringify(p));
    }
    from = to;
  }
}
test("prototype keeps domain IDs, a real portal and a clean base world", () => {
  assert.equal(lifeFactoryWorld.id, factoryQualityTargets.world);
  assert.equal(lifeFactoryWorld.navigation, undefined);
  assert.equal(
    new Set(layout.entities.map((x) => x.id)).size,
    layout.entities.length,
  );
  const exit = layout.entities.find((x) => x.id === lifeFactory.exit)!;
  assert.equal(exit.target, "dongcheng");
  assert.equal(layout.navigation?.footprints[exit.id], undefined);
  assert(canStand(layout, exit));
});
test("furniture uses matching footprints and keeps the doorway open", () => {
  for (const { id, kind, x, y } of layout.entities) {
    if (kind === "portal") continue;
    const size =
      kind === "npc" ? { halfX: 0.24, halfY: 0.24 } : factoryFurniture.size(id);
    assert(size);
    assert.deepEqual(layout.navigation?.footprints[id], {
      left: x - size.halfX,
      right: x + size.halfX,
      top: y - size.halfY,
      bottom: y + size.halfY,
    });
    assert(!canStand(layout, { x, y }));
  }
  assert(canStand(layout, { x: 4.5, y: 7.65 }));
  assert(!canStand(layout, { x: 3.6, y: 7.65 }));
  assert(!canStand(layout, { x: 5.4, y: 7.65 }));
});
test("walk from the door to Lin and the bench, then back to Lin and out without clipping", () => {
  const a = layout.navigation!.approaches;
  const points = [
    lifeFactory.threshold,
    layout.spawn,
    a[lifeFactory.supervisor],
    a[lifeFactory.bench],
    a[lifeFactory.supervisor],
    a[lifeFactory.exit],
  ];
  for (let i = 1; i < points.length; i++) checkRoute(points[i - 1], points[i]);
});
test("four projected labels are spaced and show the actual daily text", () => {
  const labels = factoryCartonLabels(layout, 1);
  assert.deepEqual(
    labels.map((x) => x.box),
    [1, 2, 3, 4],
  );
  assert.deepEqual(
    labels.map((x) => x.label.zh),
    ["蓝色", "红色", "红色", "红色"],
  );
  assert.deepEqual(
    factoryCartonLabels(layout, 2).map((x) => x.label.zh),
    ["红色", "蓝色", "红色", "红色"],
  );
  for (let i = 1; i < labels.length; i++)
    assert(labels[i].x - labels[i - 1].x > 15);
  assert.deepEqual(factoryCartonLabels(layout, 6), []);
});

test("the factory door joins the Life-only southern pavement and is absent from Travel", async () => {
  const { dongchengStreet } = await import(
    "../apps/web/src/dongcheng-street.ts"
  );
  const { worldById } = await import("../packages/core/content.ts");
  const { lifeWorldById } = await import("../packages/core/life-worlds.ts");
  const base = worldById.get("dongcheng")!;
  const lifeStreet = dongchengStreet(base, true);
  assert.deepEqual(
    lifeStreet.navigation?.approaches[lifeFactory.door],
    lifeFactory.doorstep,
  );
  assert.equal(
    lifeStreet.entities.find(({ id }) => id === lifeFactory.door)?.target,
    lifeFactory.world,
  );
  assert.equal(lifeStreet.navigation?.footprints[lifeFactory.door], undefined);
  assert(
    !dongchengStreet(base).entities.some(({ id }) => id === lifeFactory.door),
  );
  assert.equal(worldById.get(lifeFactory.world), undefined);
  assert.equal(lifeWorldById("uk", lifeFactory.world), undefined);
  assert.equal(lifeWorldById("china", lifeFactory.world), lifeFactoryWorld);
  const southernWalk = { x: 3.72, y: 12.4 };
  assert(canStand(lifeStreet, southernWalk));
  assert(canStand(lifeStreet, lifeFactory.doorstep));
  assert(
    distance(
      route(lifeStreet, southernWalk, lifeFactory.doorstep, 0.11).at(-1) ??
        southernWalk,
      lifeFactory.doorstep,
    ) < 0.12,
  );
});

test("quarantine pallet has a reachable separate approach without blocking the exit", () => {
  const a = layout.navigation!.approaches;
  checkRoute(a[lifeFactory.bench], a[lifeFactory.quarantine]);
  checkRoute(a[lifeFactory.quarantine], a[lifeFactory.supervisor]);
  checkRoute(a[lifeFactory.quarantine], a[lifeFactory.exit]);
});

test("one actual selected carton leaves the bench and grounds on the pallet on reload", () => {
  for (const stage of ["received", "carrying", "parked", "reported"] as const) {
    const objects = factoryCartonPlacements(layout, { box: 2, stage });
    assert.deepEqual(
      objects.filter((x) => x.location !== "bench").map((x) => x.box),
      stage === "received" ? [] : [2],
    );
    const selected = objects[1];
    if (stage === "parked" || stage === "reported") {
      assert.equal(selected.location, "pallet");
      if (selected.location === "pallet")
        assert.deepEqual(selected.foot, lifeFactory.pallet);
    }
    assert.equal(
      factoryCartonLabels(layout, 2, { box: 2, stage }).length,
      stage === "carrying" ? 3 : 4,
    );
  }
});

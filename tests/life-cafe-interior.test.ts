import assert from "node:assert/strict";
import test from "node:test";
import { hutongLane } from "../apps/web/src/hutong-lane.ts";
import {
  lifeCafeExteriorFurniture,
  lifeCafeFurniture,
  lifeCafeInterior,
} from "../apps/web/src/life-cafe-interior.ts";
import { worldById } from "../packages/core/content.ts";
import { lifeCafe, lifeCafeWorld } from "../packages/core/life-cafe-world.ts";
import {
  canStand,
  distance,
  route,
  type Point,
  type World,
} from "../packages/core/world.ts";

function walk(world: World, from: Point, to: Point) {
  assert.ok(canStand(world, from));
  assert.ok(canStand(world, to));
  let start = from;
  const path = route(world, from, to, 0.11);
  assert.ok(distance(path.at(-1) ?? from, to) <= 0.12);
  for (const end of path) {
    for (let part = 1; part <= 8; part++) {
      const x = start.x + ((end.x - start.x) * part) / 8;
      const y = start.y + ((end.y - start.y) * part) / 8;
      assert.ok(canStand(world, { x, y }), `Obstacle at ${x}, ${y}`);
    }
    start = end;
  }
}

test("full café route follows clear aisles between physical fixtures and returns through the real portal", () => {
  const cafe = lifeCafeInterior(lifeCafeWorld);
  assert.ok(cafe.navigation);
  const { approaches, footprints } = cafe.navigation;
  assert.deepEqual(
    cafe.entities.filter(({ kind }) => kind === "npc").map(({ id }) => id),
    [lifeCafe.barista],
  );
  for (const id of [
    lifeCafe.espresso,
    lifeCafe.pickup,
    lifeCafe.table,
    lifeCafe.chair,
  ]) {
    const point = cafe.entities.find((entity) => entity.id === id)!;
    const size = lifeCafeFurniture.size(id)!;
    const { left, right, top, bottom } = footprints[id];
    assert.equal(point.x - size.halfX, left);
    assert.equal(point.x + size.halfX, right);
    assert.equal(point.y - size.halfY, top);
    assert.equal(point.y + size.halfY, bottom);
    assert.equal(canStand(cafe, point), false);
    walk(cafe, cafe.spawn, approaches[id]);
    walk(cafe, approaches[id], approaches[lifeCafe.exit]);
  }
  assert.deepEqual(
    cafe.entities.find(({ kind }) => kind === "portal"),
    {
      id: lifeCafe.exit,
      kind: "portal",
      x: lifeCafe.threshold.x,
      y: lifeCafe.threshold.y,
      label: "Về ngõ Hutong",
      target: lifeCafe.street,
    },
  );
  assert.equal(canStand(cafe, lifeCafe.threshold), true);
  assert.ok(lifeCafeFurniture.size(lifeCafe.exit));
  assert.equal(Object.hasOwn(footprints, lifeCafe.exit), false);
  const orderFlow = [
    cafe.spawn,
    ...[
      lifeCafe.barista,
      lifeCafe.pickup,
      lifeCafe.table,
      lifeCafe.pickup,
      lifeCafe.exit,
    ].map((id) => approaches[id]),
  ];
  for (let i = 1; i < orderFlow.length; i++) {
    walk(cafe, orderFlow[i - 1], orderFlow[i]);
  }
});

test("new side frontage fits near Hutong's restaurant without rerouting existing interactions", () => {
  const base = hutongLane(worldById.get(lifeCafe.street)!);
  assert.ok(base.navigation);
  const facade = lifeCafe.facade;
  const size = lifeCafeExteriorFurniture.size(lifeCafe.facadeId)!;
  assert.equal(facade.right - facade.left, size.halfX * 2);
  assert.equal(facade.bottom - facade.top, size.halfY * 2);
  for (const { left, right, top, bottom } of Object.values(
    base.navigation.footprints,
  )) {
    assert.ok(
      right <= facade.left ||
        left >= facade.right ||
        bottom <= facade.top ||
        top >= facade.bottom,
    );
  }
  const combined = {
    ...base,
    entities: [
      ...base.entities,
      {
        id: lifeCafe.facadeId,
        kind: "building" as const,
        x: (facade.left + facade.right) / 2,
        y: (facade.top + facade.bottom) / 2,
      },
    ],
    navigation: {
      ...base.navigation,
      footprints: {
        ...base.navigation.footprints,
        [lifeCafe.facadeId]: facade,
      },
    },
  };
  walk(combined, base.spawn, lifeCafe.doorstep);
  for (const point of Object.values(base.navigation.approaches))
    walk(combined, base.spawn, point);
  assert.equal(canStand(combined, lifeCafe.entrance), false);
  assert.equal(
    base.entities.some(
      ({ id }) => id === lifeCafe.door || id === lifeCafe.facadeId,
    ),
    false,
  );
});

test("does not mutate the registered source or decorate the London/Travel café", () => {
  const original = JSON.stringify(lifeCafeWorld);
  const layout = lifeCafeInterior(lifeCafeWorld);
  assert.equal(lifeCafeInterior(lifeCafeWorld), layout);
  assert.equal(JSON.stringify(lifeCafeWorld), original);
  assert.equal(worldById.has(lifeCafe.world), false);
  const london = worldById.get("london-cafe")!;
  assert.equal(lifeCafeInterior(london), london);
});

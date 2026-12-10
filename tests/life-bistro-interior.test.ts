import assert from "node:assert/strict";
import test from "node:test";
import { hutongLane } from "../apps/web/src/hutong-lane.ts";
import {
  lifeBistroExteriorFurniture,
  lifeBistroFurniture,
  lifeBistroInterior,
} from "../apps/web/src/life-bistro-interior.ts";
import {
  lifeBistro,
  lifeBistroWorld,
} from "../packages/core/life-bistro-world.ts";
import { lifeCafe } from "../packages/core/life-cafe-world.ts";
import { worldById } from "../packages/core/content.ts";
import {
  canStand,
  distance,
  route,
  type Point,
  type World,
} from "../packages/core/world.ts";

function walk(world: World, from: Point, target: Point) {
  assert.ok(canStand(world, from), "walk starts on valid ground");
  assert.ok(
    canStand(world, target),
    "walk targets a fixture approach, not a footprint",
  );
  const path = route(world, from, target, 0.11);
  assert.ok(
    distance(path.at(-1) ?? from, target) <= 0.12,
    "exact approach is reachable",
  );
  let start = from;
  for (const end of path) {
    for (let sample = 1; sample <= 8; sample++) {
      const x = start.x + ((end.x - start.x) * sample) / 8;
      const y = start.y + ((end.y - start.y) * sample) / 8;
      assert.ok(canStand(world, { x, y }), `Blocked at ${x}, ${y}`);
    }
    start = end;
  }
}

test("communal table has two real opposing seats, tea counter, host and a traversable exit", () => {
  const world = lifeBistroInterior(lifeBistroWorld);
  assert.ok(world.navigation);
  const { approaches, footprints } = world.navigation;
  const fixtures = new Map(world.entities.map((item) => [item.id, item]));
  const names = world.entities
    .filter(({ kind }) => kind === "npc")
    .map(({ id }) => id);
  assert.deepEqual(names, [lifeBistro.host]);
  assert.equal(fixtures.get(lifeBistro.exit)?.target, lifeBistro.street);
  assert.ok(canStand(world, lifeBistro.threshold));
  assert.equal(Object.hasOwn(footprints, lifeBistro.exit), false);
  assert.ok(lifeBistroFurniture.size(lifeBistro.exit));
  const table = fixtures.get(lifeBistro.table)!;
  const seat = fixtures.get(lifeBistro.playerChair)!;
  const opposite = fixtures.get(lifeBistro.guestChair)!;
  assert.equal(seat.x, table.x);
  assert.equal(opposite.x, table.x);
  assert.ok(seat.y < table.y && table.y < opposite.y);
  assert.ok(footprints[seat.id].bottom < footprints[table.id].top);
  assert.ok(footprints[opposite.id].top > footprints[table.id].bottom);
  for (const id of [
    lifeBistro.tray,
    lifeBistro.table,
    lifeBistro.counter,
    lifeBistro.lamp,
    seat.id,
    opposite.id,
  ]) {
    const { x, y } = fixtures.get(id)!;
    const { halfX, halfY } = lifeBistroFurniture.size(id)!;
    assert.deepEqual(footprints[id], {
      left: x - halfX,
      top: y - halfY,
      right: x + halfX,
      bottom: y + halfY,
    });
    assert.equal(
      canStand(world, { x, y }),
      false,
      "rendered fixtures block walking",
    );
  }
  assert.deepEqual(approaches[lifeBistro.table], lifeBistro.tableApproach);
  const stops = [
    lifeBistro.host,
    lifeBistro.playerChair,
    lifeBistro.tray,
    lifeBistro.table,
    lifeBistro.host,
    lifeBistro.exit,
  ];
  let at = world.spawn;
  for (const id of stops) {
    walk(world, at, approaches[id]);
    at = approaches[id];
  }
});

test("east Hutong bistro frontage preserves actual restaurant, café and old aisle routes", () => {
  const base = hutongLane(worldById.get("hutong")!, true);
  assert.ok(base.navigation);
  const before = JSON.stringify(base);
  const facade = lifeBistro.facade;
  const { halfX, halfY } = lifeBistroExteriorFurniture.size(
    lifeBistro.facadeId,
  )!;
  assert.equal(facade.right - facade.left, halfX * 2);
  assert.equal(facade.bottom - facade.top, halfY * 2);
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
        id: lifeBistro.facadeId,
        kind: "building" as const,
        x: (facade.left + facade.right) / 2,
        y: (facade.top + facade.bottom) / 2,
      },
      {
        id: lifeBistro.door,
        kind: "portal" as const,
        ...lifeBistro.entrance,
        target: lifeBistro.world,
      },
    ],
    navigation: {
      ...base.navigation,
      footprints: {
        ...base.navigation.footprints,
        [lifeBistro.facadeId]: facade,
      },
      approaches: {
        ...base.navigation.approaches,
        [lifeBistro.door]: lifeBistro.doorstep,
      },
    },
  };
  walk(combined, base.spawn, lifeBistro.doorstep);
  for (const at of Object.values(base.navigation.approaches))
    walk(combined, base.spawn, at);
  for (const id of ["dine", "return-street", lifeCafe.door]) {
    const at = base.navigation.approaches[id];
    walk(combined, at, lifeBistro.doorstep);
    walk(combined, lifeBistro.doorstep, at);
  }
  assert.equal(canStand(combined, lifeBistro.entrance), false);
  assert.equal(JSON.stringify(base), before);
});

test("the geometry helper never changes existing worlds or default Travel content", () => {
  const snapshot = JSON.stringify(lifeBistroWorld);
  const layout = lifeBistroInterior(lifeBistroWorld);
  assert.notEqual(lifeBistroWorld, layout);
  assert.equal(lifeBistroInterior(lifeBistroWorld), layout);
  assert.equal(JSON.stringify(lifeBistroWorld), snapshot);
  assert.equal(worldById.has(lifeBistroWorld.id), false);
  for (const id of ["restaurant", "hutong", "london-cafe"]) {
    const other = worldById.get(id)!;
    assert.equal(lifeBistroInterior(other), other);
  }
});

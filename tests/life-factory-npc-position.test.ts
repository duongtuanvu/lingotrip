import assert from "node:assert/strict";
import test from "node:test";
import { factoryLayout } from "../apps/web/src/life-factory-layout.ts";
import {
  factoryLunchPoint,
  positionFactorySupervisor,
} from "../apps/web/src/life-factory-npc-position.ts";
import {
  lifeFactory,
  lifeFactoryWorld,
} from "../packages/core/life-factory-world.ts";
import { canStand, route } from "../packages/core/world.ts";

test("the one existing supervisor carries its footprint and accessible approach to lunch", () => {
  const home = factoryLayout(lifeFactoryWorld);
  const original = home.entities.find(
    ({ id }) => id === lifeFactory.supervisor,
  )!;
  const after = positionFactorySupervisor(home, factoryLunchPoint);
  assert.notEqual(after, home);
  const actor = after.entities.filter(
    ({ id }) => id === lifeFactory.supervisor,
  );
  assert.equal(actor.length, 1);
  assert.deepEqual({ x: actor[0].x, y: actor[0].y }, factoryLunchPoint);
  assert.equal(
    home.entities.find(({ id }) => id === lifeFactory.supervisor),
    original,
  );
  assert.equal(canStand(home, original), false);
  assert.equal(canStand(after, original), true);
  assert.equal(canStand(after, factoryLunchPoint), false);
  const approach = after.navigation?.approaches[lifeFactory.supervisor];
  assert.deepEqual(approach, { x: 5, y: 2.9 });
  assert(approach && canStand(after, approach));
  const path = route(after, after.spawn, approach);
  assert.deepEqual(path.at(-1), approach);
  const transit = positionFactorySupervisor(home, { x: 4, y: 3 });
  assert.equal(
    transit.navigation?.approaches[lifeFactory.supervisor],
    undefined,
  );
  assert.notEqual(
    transit.navigation?.footprints[lifeFactory.supervisor],
    home.navigation?.footprints[lifeFactory.supervisor],
  );
});

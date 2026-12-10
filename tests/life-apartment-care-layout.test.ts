import assert from "node:assert/strict";
import test from "node:test";
import { lifeWorldById, lifeHome } from "../packages/core/life-worlds.ts";
import { canStand, distance, route } from "../packages/core/world.ts";
import {
  lifeApartmentLayout,
  lifeCareDoorApproach,
} from "../apps/web/src/life-apartment.ts";

test("the optional privacy door preserves the original apartment and all previous approaches", () => {
  const home = lifeWorldById("china", lifeHome.world)!;
  const normal = lifeApartmentLayout(home);
  const care = lifeApartmentLayout(home, true);
  const door = care.entities.find((e) => e.id === lifeHome.careDoor)!;
  assert.ok(door);
  assert.equal(
    normal.entities.find((e) => e.id === lifeHome.careDoor),
    undefined,
  );
  assert.deepEqual(
    care.entities.filter((e) => e.id !== lifeHome.careDoor),
    normal.entities,
  );
  assert.deepEqual(care.navigation!.approaches, {
    ...normal.navigation!.approaches,
    [lifeHome.careDoor]: lifeCareDoorApproach,
  });
  assert.equal(canStand(care, door), false);
  const from = care.spawn;
  for (const target of [
    lifeCareDoorApproach,
    ...Object.values(normal.navigation!.approaches),
  ]) {
    assert.ok(canStand(care, target));
    assert.ok(
      distance(route(care, from, target, 0.11).at(-1) ?? from, target) < 0.15,
    );
  }
});

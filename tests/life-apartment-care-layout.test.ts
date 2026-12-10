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

test("opt-in hygiene and laundry layouts do not replace one another or block previous approaches", () => {
  const home = lifeWorldById("china", lifeHome.world)!;
  const normal = lifeApartmentLayout(home),
    both = lifeApartmentLayout(home, true, true),
    laundryOnly = lifeApartmentLayout(home, false, true);
  assert.equal(
    laundryOnly.entities.some((x) => x.id === lifeHome.careDoor),
    false,
  );
  assert.equal(
    both.entities.filter((e) => e.id === lifeHome.laundry).length,
    1,
  );
  assert.equal(
    both.entities.filter((e) => e.id === lifeHome.careDoor).length,
    1,
  );
  assert.equal(
    normal.entities.some((x) => x.id === lifeHome.laundry),
    false,
  );
  const washer = both.entities.find((e) => e.id === lifeHome.laundry)!;
  assert.equal(canStand(both, washer), false);
  for (const target of Object.values(both.navigation!.approaches)) {
    assert.ok(canStand(both, target));
    assert.ok(
      distance(
        route(both, both.spawn, target, 0.11).at(-1) ?? both.spawn,
        target,
      ) < 0.15,
    );
  }
});

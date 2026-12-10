import assert from "node:assert/strict";
import test from "node:test";
import { airportArrivals } from "../apps/web/src/airport-arrivals.ts";
import { hotelInterior } from "../apps/web/src/hotel-interior.ts";
import { londonCafeInterior } from "../apps/web/src/london-cafe-interior.ts";
import { londonTubePlatform } from "../apps/web/src/london-tube-platform.ts";
import { worldById } from "../packages/core/content.ts";
import { experienceOwnsWorld } from "../packages/core/experiences.ts";
import {
  lifeBeginnings,
  lifeDestinations,
} from "../packages/core/life-character.ts";
import { resolveLifeStart } from "../packages/core/life-start-scenario.ts";
import {
  canStand,
  distance,
  interactionRoute,
  type World,
} from "../packages/core/world.ts";

const cases = [
  [
    "china",
    "arrival",
    "pek-arrivals",
    airportArrivals,
    "bags-info",
    "express-gate",
  ],
  ["china", "settling", "hotel", hotelInterior, "front-desk", "leave-lobby"],
  ["uk", "arrival", "london-tube", londonTubePlatform, "way-out", "to-cafe"],
  [
    "uk",
    "settling",
    "london-cafe",
    londonCafeInterior,
    "chalk-menu",
    "back-tube",
  ],
] as const;

test("Life starts cover every F01 destination and beginning without changing shared spawns", () => {
  assert.deepEqual(
    new Set(
      cases.map(([destination, beginning]) => `${destination}/${beginning}`),
    ),
    new Set(
      Object.keys(lifeDestinations).flatMap((destination) =>
        Object.keys(lifeBeginnings).map(
          (beginning) => `${destination}/${beginning}`,
        ),
      ),
    ),
  );
  for (const [destination, beginning, id] of cases) {
    const start = resolveLifeStart(destination, beginning);
    const base = worldById.get(id)!;
    assert.equal(start.world, id);
    assert.ok(
      experienceOwnsWorld(lifeDestinations[destination].experience, id),
    );
    assert.deepEqual(start.position, base.spawn);
    assert.notEqual(start.position, base.spawn);
    assert.notEqual(
      start.position,
      resolveLifeStart(destination, beginning).position,
    );
    assert.ok(start.title.length > 0 && start.intro.endsWith("."));
  }
});

for (const [destination, beginning, id, layer, landmark, exit] of cases) {
  test(`${id}: Life spawn, landmark and exit work in legacy and layered geometry`, () => {
    const start = resolveLifeStart(destination, beginning);
    const base = worldById.get(id)!;
    function expectReachable(world: World, targetId: string) {
      const entity = world.entities.find(
        (candidate) => candidate.id === targetId,
      );
      assert.ok(entity, targetId);
      const target = world.navigation?.approaches[targetId] ?? entity;
      const path = interactionRoute(world, start.position, target);
      assert.ok(
        distance(path.at(-1) ?? start.position, target) <= 1.12,
        targetId,
      );
      assert.ok(
        path.every((step) => canStand(world, step)),
        targetId,
      );
      return entity;
    }
    for (const world of [base, layer(base)]) {
      assert.ok(canStand(world, start.position), id);
      assert.equal(expectReachable(world, landmark).kind, "object");
      const portal = expectReachable(world, exit);
      assert.equal(portal.kind, "portal");
      assert.ok(
        portal.target &&
          experienceOwnsWorld(
            lifeDestinations[destination].experience,
            portal.target,
          ),
      );
      assert.ok(worldById.has(portal.target));
    }
  });
}

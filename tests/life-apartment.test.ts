import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import { experienceOwnsWorld } from "../packages/core/experiences.ts";
import { lifeHome, lifeWorldById } from "../packages/core/life-worlds.ts";
import { canStand, distance, route } from "../packages/core/world.ts";
import { dongchengStreet } from "../apps/web/src/dongcheng-street.ts";
import { lifeApartmentLayout } from "../apps/web/src/life-apartment.ts";
import { lifeClockStorageKey } from "../apps/web/src/life-clock-storage.ts";
import {
  openLifeWalk,
  persistLifeWalk,
} from "../apps/web/src/life-walk-save.ts";

test("the Life entrance and apartment are separate from the source Travel maps", () => {
  const base = worldById.get(lifeHome.street)!;
  const travel = dongchengStreet(base);
  const street = dongchengStreet(base, true);
  assert.equal(
    travel.entities.some(({ id }) => id === lifeHome.door),
    false,
  );
  assert.equal(
    base.entities.some(({ id }) => id === lifeHome.door),
    false,
  );
  assert.equal(worldById.has(lifeHome.world), false);
  assert.equal(experienceOwnsWorld("beijing", lifeHome.world), false);
  assert.equal(lifeWorldById("uk", lifeHome.world), undefined);
  assert.equal(
    street.entities.find(({ id }) => id === lifeHome.door)?.target,
    lifeHome.world,
  );
  assert(canStand(street, lifeHome.doorstep));
  const start = { x: 2.55, y: 4.65 };
  assert(canStand(street, start));
  assert(
    distance(
      route(street, start, lifeHome.doorstep).at(-1) ?? start,
      lifeHome.doorstep,
    ) < 0.16,
  );
  assert.deepEqual(
    lifeClockStorageKey({ destination: "china", world: lifeHome.world }),
    lifeClockStorageKey({ destination: "china", world: "dongcheng" }),
  );
});

test("the apartment has reachable objects and a connected, collision-safe return", () => {
  const room = lifeApartmentLayout(lifeWorldById("china", lifeHome.world)!);
  assert(canStand(room, room.spawn));
  for (const entity of room.entities) {
    const at = room.navigation?.approaches[entity.id];
    assert(at, entity.id);
    assert(canStand(room, at), entity.id);
    const final = route(room, room.spawn, at).at(-1) ?? room.spawn;
    assert(distance(final, at) < 0.16, entity.id);
    if (entity.kind !== "portal")
      assert.equal(canStand(room, entity), false, entity.id);
  }
});

test("the existing Life save round-trips the room and rejects it in a different destination", () => {
  const data = new Map<string, string>();
  const storage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
  const world = lifeWorldById("china", lifeHome.world)!;
  const walk = { world: world.id, position: { x: 4.5, y: 5.65 } };
  assert(persistLifeWalk(walk, "china", "", storage));
  assert.deepEqual(openLifeWalk("china", "", storage), {
    saved: walk,
    readOnly: false,
  });
  assert.equal(persistLifeWalk(walk, "uk", "", storage), false);
  assert.equal(data.size, 1);
});

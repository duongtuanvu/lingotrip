import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import {
  lifeOffice,
  lifeOfficeWorld,
} from "../packages/core/life-office-world.ts";
import { lifeWorldById } from "../packages/core/life-worlds.ts";
import {
  canStand,
  distance,
  route,
  type Point,
} from "../packages/core/world.ts";
import { dongchengStreet } from "../apps/web/src/dongcheng-street.ts";
import {
  hitsLifeOfficeDoor,
  officeFurniture,
  officeLayout,
} from "../apps/web/src/life-office-layout.ts";

import {
  openLifeWalk,
  persistLifeWalk,
} from "../apps/web/src/life-walk-save.ts";
import { sceneLayout } from "../apps/web/src/scene-layout.ts";

const actual = officeLayout(lifeOfficeWorld);

function assertRoute(start: Point, goal: Point, description: string) {
  assert(canStand(actual, start), "walkable start: " + description);
  assert(canStand(actual, goal), "walkable destination: " + description);
  const stops = route(actual, start, goal, 0.11);
  assert(
    distance(stops.at(-1) ?? start, goal) < 0.12,
    "reaches exact destination: " + description,
  );
  // Sample each segment rather than just its ends: a route cannot cut a desk
  // corner, clip the shelving or run through its coworker to reach a board.
  let from = start;
  for (const to of stops) {
    const count = Math.ceil(distance(from, to) / 0.025);
    for (let sample = 1; sample <= count; sample++) {
      const fraction = sample / count;
      const at = {
        x: from.x + (to.x - from.x) * fraction,
        y: from.y + (to.y - from.y) * fraction,
      };
      assert(canStand(actual, at), description + JSON.stringify(at));
    }
    from = to;
  }
}

test("office geometry uses distinct actor and portal IDs without expanding Travel or London", () => {
  assert.equal(worldById.has(lifeOffice.world), false);
  assert.equal(lifeWorldById("china", lifeOffice.world), lifeOfficeWorld);
  assert.equal(sceneLayout(lifeOffice.world, "").office, true);
  assert.equal(sceneLayout(lifeOffice.world, "").layered, true);
  assert.equal(lifeWorldById("uk", lifeOffice.world), undefined);
  assert.equal(lifeOfficeWorld.tiles.length, actual.width * actual.height);
  assert.equal(
    new Set(actual.entities.map(({ id }) => id)).size,
    actual.entities.length,
  );
  const exit = actual.entities.find(({ id }) => id === lifeOffice.exit);
  assert.equal(exit?.kind, "portal");
  assert.equal(exit?.target, lifeOffice.street);
  assert.equal(
    actual.entities.find(({ id }) => id === lifeOffice.coworker)?.kind,
    "npc",
  );
  assert.equal(
    actual.entities.find(({ id }) => id === lifeOffice.meetingBoard)?.kind,
    "object",
  );
  const sourceStreet = worldById.get(lifeOffice.street)!;
  assert.equal(officeLayout(sourceStreet), sourceStreet);
  const standard = dongchengStreet(sourceStreet);
  const street = dongchengStreet(sourceStreet, true);
  assert.equal(
    standard.entities.some(({ id }) => id === lifeOffice.door),
    false,
  );
  assert.equal(
    sourceStreet.entities.some(({ id }) => id === lifeOffice.door),
    false,
  );
  assert.equal(
    street.entities.filter(({ id }) => id === lifeOffice.door).length,
    1,
  );
  const entry = street.entities.find(({ id }) => id === lifeOffice.door);
  assert.equal(entry?.kind, "portal");
  assert.equal(entry?.target, lifeOffice.world);
  assert.deepEqual(
    street.navigation?.approaches[lifeOffice.door],
    lifeOffice.doorstep,
  );
  assert(!canStand(street, { x: 8.21, y: 1.78 }));
  assert(canStand(street, lifeOffice.entrance));
  assert(canStand(street, lifeOffice.doorstep));
  assert(
    distance(
      route(street, street.spawn, lifeOffice.doorstep, 0.11).at(-1) ??
        street.spawn,
      lifeOffice.doorstep,
    ) < 0.12,
  );
});

test("the physical footprint matches each furniture asset, while the exit threshold stays open", () => {
  assert.equal(lifeOfficeWorld.navigation, undefined);
  const nav = actual.navigation!;
  for (const item of actual.entities) {
    const rect = nav.footprints[item.id];
    if (item.kind === "portal") {
      assert.equal(rect, undefined);
      assert(canStand(actual, item));
      continue;
    }
    assert(rect, item.id);
    assert.equal(canStand(actual, item), false, item.id);
    if (item.kind === "npc") continue;
    const size = officeFurniture.size(item.id);
    assert(size, item.id);
    assert.deepEqual(rect, {
      left: item.x - size.halfX,
      right: item.x + size.halfX,
      top: item.y - size.halfY,
      bottom: item.y + size.halfY,
    });
  }
  assert(canStand(actual, { x: actual.spawn.x, y: 7.65 }));
  assert.equal(canStand(actual, { x: actual.spawn.x - 0.9, y: 7.65 }), false);
  assert.equal(canStand(actual, { x: actual.spawn.x + 0.9, y: 7.65 }), false);
});

test("spawn → coworker → board → coworker → exit is reachable on both axes", () => {
  const ids = [
    lifeOffice.coworker,
    lifeOffice.meetingBoard,
    lifeOffice.coworker,
    lifeOffice.exit,
  ];
  let from = actual.spawn;
  for (const id of ids) {
    const at = actual.navigation?.approaches[id];
    assert(at, id);
    const item = actual.entities.find((entity) => entity.id === id);
    assert(item, id);
    assert(distance(item, at) < 1.1, "interaction is within range: " + id);
    assertRoute(from, at, id);
    from = at;
  }
  assertRoute(
    { x: 5.5, y: 4.64 },
    { x: 8.4, y: 4.64 },
    "around the meeting table",
  );
});

test("China Life walk saves and reloads inside the office without altering unrelated storage", () => {
  const data = new Map<string, string>([
    ["travel", "travel-save"],
    ["wallet", "wallet-save"],
  ]);
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
  const officeWalk = { world: actual.id, position: { x: 4.5, y: 4.25 } };
  assert(persistLifeWalk(officeWalk, "china", "", storage));
  assert.deepEqual(openLifeWalk("china", "", storage), {
    saved: officeWalk,
    readOnly: false,
  });
  assert.equal(persistLifeWalk(officeWalk, "uk", "", storage), false);
  assert.equal(
    persistLifeWalk(
      { ...officeWalk, position: { x: 9, y: 4.25 } },
      "china",
      "",
      storage,
    ),
    false,
  );
  assert.equal(data.get("travel"), "travel-save");
  assert.equal(data.get("wallet"), "wallet-save");

  // A previous coordinate on a fixture must resolve to an actual walkable tile.
  const desk = actual.entities.find(
    ({ id }) => id === "life-office-workstation",
  );
  assert(desk);
  assert(
    persistLifeWalk({ world: actual.id, position: desk }, "china", "", storage),
  );
  const recovered = openLifeWalk("china", "", storage).saved;
  assert(recovered && canStand(actual, recovered.position));
  assert.notDeepEqual(recovered.position, { x: desk.x, y: desk.y });
  assertRoute(actual.spawn, recovered.position, "recovered save");
});

test("physical portal openings, not their walls or floor, accept a pointer hit", () => {
  const foot = { x: 200, y: 250 };
  for (const [id, lift] of [
    [lifeOffice.door, 18],
    [lifeOffice.exit, 28],
  ] as const) {
    assert(hitsLifeOfficeDoor(id, foot, { x: foot.x, y: foot.y - lift }));
    assert(!hitsLifeOfficeDoor(id, foot, { x: foot.x + 31, y: foot.y - lift }));
    assert(!hitsLifeOfficeDoor(id, foot, { x: foot.x, y: foot.y + 4 }));
    assert(!hitsLifeOfficeDoor(id, foot, { x: foot.x, y: foot.y - 54 }));
  }
  assert(
    !hitsLifeOfficeDoor(lifeOffice.facadeId, foot, {
      x: foot.x,
      y: foot.y - 18,
    }),
  );
});

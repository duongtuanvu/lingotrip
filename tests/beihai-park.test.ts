import { test } from "node:test";
import assert from "node:assert/strict";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, route } from "../packages/core/world.ts";
import { browserSavePosition } from "../apps/web/src/save.ts";
import {
  beihaiArrival,
  beihaiFurniture,
  beihaiPark,
  usesLayeredBeihai,
} from "../apps/web/src/beihai-park.ts";

const base = worldById.get("beihai")!,
  park = beihaiPark(base),
  flag = "?beihai=layered";
test("Beihai keeps IDs, lessons, and both authored links accessible", () => {
  assert.ok(usesLayeredBeihai(base.id, flag));
  assert.ok(usesLayeredBeihai(base.id, ""));
  assert.ok(!usesLayeredBeihai(base.id, "?beihai=legacy"));
  assert.ok(!usesLayeredBeihai("palace", ""));
  assert.deepEqual(
    park.entities
      .slice(0, base.entities.length)
      .map(({ id, label, role, target }) => [id, label, role, target]),
    base.entities.map(({ id, label, role, target }) => [
      id,
      label,
      role,
      target,
    ]),
  );
  for (const e of park.entities.filter((e) => e.label)) {
    const goal = park.navigation?.approaches[e.id];
    assert.ok(goal && canStand(park, goal), e.id);
    assert.ok(
      distance(route(park, park.spawn, goal, 0.11).at(-1) ?? park.spawn, goal) <
        0.14,
      e.id,
    );
    if (e.kind === "object") assert.ok(beihaiFurniture.size(e.id), e.id);
  }
  for (const from of ["dongcheng", "palace"]) {
    const p = beihaiArrival(from, base.id, flag);
    assert.ok(p && canStand(park, p));
    assert.deepEqual(beihaiArrival(from, base.id, ""), p);
    assert.equal(beihaiArrival(from, base.id, "?beihai=legacy"), undefined);
  }
});
test("the physical bridge connects the island while preventing shortcuts across the water", () => {
  for (const point of [
    { x: 5.5, y: 3 },
    { x: 12.2, y: 4.8 },
    { x: 8.04, y: 5.5 },
    { x: 9.63, y: 5.5 },
    { x: 8.75, y: 2.66 },
  ])
    assert.ok(!canStand(park, point), JSON.stringify(point));
  const island = { x: 7.5, y: 4 };
  const path = route(park, park.spawn, island, 0.11);
  assert.ok(distance(path.at(-1)!, island) < 0.13);
  assert.ok(
    path.some((p) => p.x > 8.1 && p.x < 9.6 && p.y > 4.16 && p.y < 6.65),
  );
  assert.ok(path.every((p) => canStand(park, p)));
  assert.ok(!canStand(base, island));
  assert.deepEqual(browserSavePosition(base, island, flag), island);
  assert.deepEqual(browserSavePosition(base, island, ""), island);
  assert.deepEqual(
    browserSavePosition(base, island, "?beihai=legacy"),
    base.spawn,
  );
  const old = browserSavePosition(base, base.spawn, "");
  assert.ok(old && canStand(park, old));
  assert.equal(browserSavePosition(base, { x: 99, y: 99 }, flag), null);
});

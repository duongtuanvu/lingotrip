import assert from "node:assert/strict";
import { test } from "node:test";
import { worldById } from "../packages/core/content.ts";
import { browserSavePosition } from "../apps/web/src/save.ts";
import { canStand, distance, route } from "../packages/core/world.ts";
import {
  dongchengArrival,
  dongchengStreet,
  usesLayeredDongcheng,
} from "../apps/web/src/dongcheng-street.ts";

const original = worldById.get("dongcheng")!;
test("Dongcheng preserves identifiers, destinations and reachable authored interactions", () => {
  assert.equal(usesLayeredDongcheng("dongcheng", ""), true);
  assert.equal(usesLayeredDongcheng("hutong", "?dongcheng=layered"), false);
  assert.equal(usesLayeredDongcheng("dongcheng", "?dongcheng=layered"), true);
  assert.equal(usesLayeredDongcheng("dongcheng", "?dongcheng=legacy"), false);
  const world = dongchengStreet(original);
  const signature = (w: typeof original) =>
    w.entities.map(({ id, kind, label, target, role }) => ({
      id,
      kind,
      label,
      target,
      role,
    }));
  assert.deepEqual(signature(world), signature(original));
  assert.ok(canStand(world, world.spawn));
  for (const e of world.entities.filter((e) => e.label)) {
    const approach = world.navigation?.approaches[e.id];
    assert.ok(approach && canStand(world, approach), e.id);
    assert.ok(
      distance(route(world, world.spawn, approach, 0.11).at(-1)!, approach) <
        0.12,
      e.id,
    );
  }
  for (const id of ["to-hotel", "to-shop", "back-metro"]) {
    const e = world.entities.find((e) => e.id === id)!;
    assert.equal(canStand(world, e), false, id);
    const p = world.navigation!.approaches[id];
    assert.equal(p.x, e.x, id);
    assert.ok(p.y > e.y, id);
  }
});

test("Both sidewalks are connected via zebra crossing but not the vehicle lanes", () => {
  const world = dongchengStreet(original);
  const start = { x: 8.6, y: 9.5 },
    end = { x: 8.6, y: 5.2 };
  assert.ok(canStand(world, { x: 8.6, y: 7.5 }));
  assert.equal(canStand(world, { x: 5.6, y: 7.5 }), false);
  assert.ok(distance(route(world, start, end, 0.11).at(-1)!, end) < 0.12);
  const source = { x: 4.65, y: 5.5 },
    across = { x: 4.65, y: 9.25 };
  const detour = route(world, source, across, 0.11);
  assert.ok(distance(detour.at(-1)!, across) < 0.12);
  assert.ok(
    detour.some((p) => p.x >= 7.9 && p.x <= 9.5),
    "route goes via crossing",
  );
});

test("Returning from each connected map lands near its own street entrance", () => {
  const world = dongchengStreet(original);
  for (const id of [
    "dongzhimen",
    "pek-arrivals",
    "hutong",
    "hotel",
    "convenience",
    "beihai",
  ]) {
    const portal = worldById
      .get(id)!
      .entities.find((e) => e.target === original.id)!;
    const expected = world.entities.find((e) => e.target === id)!;
    const arrival = dongchengArrival(
      id,
      portal.id,
      original,
      "?dongcheng=layered",
    )!;
    assert.ok(canStand(world, arrival), id);
    assert.ok(distance(arrival, expected) < 2, id);
    assert.deepEqual(
      dongchengArrival(id, portal.id, original, ""),
      arrival,
      id,
    );
    assert.equal(
      dongchengArrival(id, portal.id, original, "?dongcheng=legacy"),
      undefined,
      id,
    );
  }
});

test("Dongcheng rollout safely restores old coordinates and an exact layered-only save", () => {
  const world = dongchengStreet(original);
  const old = { x: 5, y: 11.1 };
  const current = { x: 2.5, y: 11.1 };
  assert.equal(canStand(original, old), true);
  assert.equal(canStand(world, old), false);
  assert.equal(canStand(world, current), true);
  assert.equal(canStand(original, current), false);
  const recovered = browserSavePosition(original, old, "")!;
  assert.ok(canStand(world, recovered));
  assert.notDeepEqual(recovered, old);
  assert.deepEqual(
    browserSavePosition(original, old, "?dongcheng=legacy"),
    old,
  );
  assert.deepEqual(browserSavePosition(original, current, ""), current);
  assert.deepEqual(
    browserSavePosition(original, current, "?dongcheng=layered"),
    current,
  );
  assert.deepEqual(
    browserSavePosition(original, current, "?dongcheng=legacy"),
    original.spawn,
  );
});

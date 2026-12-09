import { test } from "node:test";
import assert from "node:assert/strict";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, route } from "../packages/core/world.ts";
import { browserSavePosition } from "../apps/web/src/save.ts";
import {
  hutongArrival,
  hutongFurniture,
  hutongLane,
  usesLayeredHutong,
} from "../apps/web/src/hutong-lane.ts";

const base = worldById.get("hutong")!,
  lane = hutongLane(base),
  flag = "?hutong=layered";
test("Hutong preserves authored targets, portal links and physical access for all quest anchors", () => {
  assert.ok(usesLayeredHutong("hutong", flag));
  assert.ok(usesLayeredHutong("hutong", ""));
  assert.ok(!usesLayeredHutong("hutong", "?hutong=legacy"));
  assert.deepEqual(
    lane.entities
      .slice(0, base.entities.length)
      .map(({ id, label, target, role }) => [id, label, target, role]),
    base.entities.map(({ id, label, target, role }) => [
      id,
      label,
      target,
      role,
    ]),
  );
  for (const e of lane.entities.filter((e) => e.label)) {
    const target = lane.navigation?.approaches[e.id];
    assert.ok(target && canStand(lane, target), e.id);
    assert.ok(
      distance(
        route(lane, lane.spawn, target, 0.11).at(-1) ?? lane.spawn,
        target,
      ) < 0.17,
      e.id,
    );
    if (e.kind === "object") assert.ok(hutongFurniture.size(e.id), e.id);
  }
  for (const id of [
    "court",
    "hutong-home",
    "hutong-restaurant-front",
    "architecture-sample",
    "wood-rail",
    "garden-pot",
  ]) {
    assert.ok(!canStand(lane, lane.entities.find((e) => e.id === id)!), id);
  }
  for (const from of ["dongcheng", "market", "restaurant"]) {
    const p = hutongArrival(from, "hutong", flag);
    assert.ok(p && canStand(lane, p), from);
    assert.deepEqual(hutongArrival(from, "hutong", ""), p);
    assert.equal(hutongArrival(from, "hutong", "?hutong=legacy"), undefined);
  }
});
test("Hutong retains layered-only saves and recovers safely in legacy mode", () => {
  const saved = { x: 5, y: 4.1 };
  assert.ok(canStand(lane, saved));
  assert.ok(!canStand(base, saved));
  assert.deepEqual(browserSavePosition(base, saved, flag), saved);
  assert.deepEqual(
    browserSavePosition(base, saved, "?hutong=legacy"),
    base.spawn,
  );
  const recovered = browserSavePosition(
    base,
    lane.entities.find((e) => e.id === "court")!,
    flag,
  );
  assert.ok(recovered && canStand(lane, recovered));
  assert.equal(browserSavePosition(base, { x: 99, y: 99 }, flag), null);
});

test("default lane recovers blocked legacy saves, retaining positions of the expanded layer", () => {
  const base = worldById.get("hutong")!,
    map = hutongLane(base);
  const old = { x: 1.65, y: 3.3 },
    current = { x: 2.75, y: 3.3 };
  assert.ok(canStand(base, old));
  assert.ok(!canStand(map, old));
  assert.ok(canStand(map, browserSavePosition(base, old, "")!));
  assert.ok(canStand(map, current));
  assert.ok(!canStand(base, current));
  assert.deepEqual(browserSavePosition(base, current, ""), current);
  assert.deepEqual(
    browserSavePosition(base, current, "?hutong=legacy"),
    base.spawn,
  );
});

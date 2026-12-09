import test from "node:test";
import assert from "node:assert/strict";
import { worlds } from "../packages/core/content.ts";
import {
  canStand,
  distance,
  interactionRoute,
  move,
  project,
  route,
  unproject,
  validateWorlds,
  loadWorld,
} from "../packages/core/world.ts";
import { fresh, readProfile } from "../packages/core/profile.ts";
const w = worlds[0];
test("isometric projection round trips ground coordinates", () => {
  for (const p of [
    { x: 0, y: 0 },
    { x: 2.5, y: 9.75 },
    { x: 13, y: 12 },
  ])
    assert.deepEqual(unproject(project(p)), p);
});
test("a large frame step cannot tunnel through an obstacle or the map boundary", () => {
  const block = w.entities.find((e) => e.kind === "tree")!;
  const start = { x: block.x - 1, y: block.y };
  assert.ok(canStand(w, start));
  const stopped = move(w, start, { x: 2.6, y: 0 });
  assert.ok(stopped.x < block.x);
  assert.ok(canStand(w, stopped));
  assert.ok(move(w, w.spawn, { x: -40, y: 0 }).x >= 0.25);
});
test("click navigation reaches walking distance to an NPC while avoiding blocked tiles", () => {
  const npc = w.entities.find((e) => e.kind === "npc")!;
  const steps = route(w, w.spawn, npc, 1.02);
  assert.ok(steps.length);
  let current = w.spawn;
  for (const p of steps) {
    assert.ok(canStand(w, p));
    current = move(w, current, { x: p.x - current.x, y: p.y - current.y });
  }
  assert.ok(distance(current, npc) < 1.25);
});
test("cross-map destination and Tiled structure are checked", () => {
  assert.doesNotThrow(() => validateWorlds(worlds));
  assert.throws(() => validateWorlds([w]), /Unknown portal target/);
  assert.throws(() => loadWorld({ orientation: "orthogonal" }), /isometric/);
});
test("progress validates names, positions, avatar and ensures sensible legacy fallback", () => {
  const p = fresh();
  assert.deepEqual(readProfile(p), p);
  assert.equal(readProfile({ ...p, name: " <svg>" }), null);
  assert.equal(readProfile({ ...p, position: { x: -150, y: 2 } }), null);
  assert.equal(readProfile({ ...p, avatar: "invalid" }), null);
  assert.equal(readProfile({ ...p, version: 2 }), null);
});

test("interaction path still approaches a parcel when the start grid cell is in range but the player is not", () => {
  const market = worlds.find((w) => w.id === "market")!;
  // The panorama mode keeps only actionable entities as floor obstacles.
  const corridor = {
    ...market,
    entities: market.entities.filter((e) => e.label),
  };
  const parcel = { x: 4.75, y: 10.75 };
  const visitor = { x: 5.99, y: 10.5 };
  assert.ok(distance(visitor, parcel) > 1.12);
  assert.deepEqual(route(corridor, visitor, parcel, 1.02), []);
  const walk = interactionRoute(corridor, visitor, parcel);
  assert.ok(walk.length > 0);
  assert.ok(distance(walk.at(-1)!, parcel) <= 1.12);
  assert.ok(walk.every((p) => canStand(corridor, p)));
});

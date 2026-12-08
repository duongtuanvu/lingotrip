import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { worldById, chinaWorlds } from "../packages/core/content.ts";
import { route } from "../packages/core/world.ts";
import { atmosphereFor, worldNote } from "../apps/web/src/world-atmosphere.ts";
import { stickVector } from "../apps/web/src/mobile-controls.ts";
import { horizontalFollow } from "../apps/web/src/world-perspective.ts";

test("six interior learning props remain reachable and include complete interaction notes", () => {
  for (const [worldId, id] of [
    ["restaurant", "pickup-tray"],
    ["restaurant", "tea-cups"],
    ["hotel", "lobby-seats"],
    ["hotel", "key-card-stand"],
    ["convenience", "bottle-rack"],
    ["convenience", "receipt-holder"],
  ]) {
    const world = worldById.get(worldId)!;
    const entity = world.entities.find((entry) => entry.id === id);
    assert.ok(entity?.kind === "object", id);
    assert.ok(route(world, world.spawn, entity, 1.02).length > 0, id);
    assert.match(worldNote(worldId, id, "object") ?? "", /[.!?]$/u);
    assert.equal(worldNote("market", id, "object"), undefined);
  }
});

test("every Beijing theme selects an existing original ambience but unknown themes stay silent", () => {
  const props = chinaWorlds.map((w) => atmosphereFor(w.theme));
  assert.equal(props.length, 10);
  for (const entry of props) {
    assert.ok(entry);
    assert.ok(entry.source.startsWith("/audio/ambience/"));
    assert.ok(existsSync("apps/web/public" + entry.source));
  }
  assert.equal(new Set(props.map((x) => x?.sound)).size, 4);
  assert.equal(atmosphereFor("constructor"), undefined);
  assert.equal(atmosphereFor(), undefined);
});

test("portrait camera filters tiny changes and thumb stick has a neutral center", () => {
  assert.equal(horizontalFollow(140, 149, 0.25, 320), 140);
  assert.equal(horizontalFollow(140, 180, 0.25, 320), 150);
  assert.equal(horizontalFollow(140, 149, 1, 320), 149);
  assert.equal(horizontalFollow(140, 149, 0.25, 900), 142.25);
  assert.deepEqual(stickVector(3, -3, 28), { x: 0, y: 0 });
  assert.deepEqual(stickVector(80, 0, 28), { x: 1, y: 0 });
  const v = stickVector(-12, 0, 28);
  assert.ok(v.x < 0 && v.x > -1);
});

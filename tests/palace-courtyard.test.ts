import assert from "node:assert/strict";
import { test } from "node:test";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, route } from "../packages/core/world.ts";
import {
  palaceArrival,
  palaceCourtyard,
  usesLayeredPalace,
} from "../apps/web/src/palace-courtyard.ts";
import { browserSavePosition } from "../apps/web/src/save.ts";

const palace = worldById.get("palace")!;
const park = worldById.get("beihai")!;
const world = palaceCourtyard(palace);
const query = "?palace=layered";
test("Palace geometry physically connects all original exhibits, docent and park exit", () => {
  const signature = ({
    id,
    kind,
    label,
    target,
    role,
    look,
  }: (typeof palace.entities)[number]) => ({
    id,
    kind,
    label,
    target,
    role,
    look,
  });
  assert.deepEqual(
    world.entities.slice(0, palace.entities.length).map(signature),
    palace.entities.map(signature),
  );
  for (const e of world.entities.filter((e) => e.label)) {
    const p = world.navigation!.approaches[e.id];
    assert.ok(p && canStand(world, p), e.id);
    assert.ok(
      distance(route(world, world.spawn, p, 0.11).at(-1)!, p) < 0.15,
      e.id,
    );
  }
  for (const id of [
    "palace-gate",
    "court-hall-west",
    "court-hall-east",
    "ceramics-case",
  ])
    assert.equal(
      canStand(world, world.entities.find((e) => e.id === id)!),
      false,
      id,
    );
  assert.ok(canStand(world, { x: 7.9, y: 5.5 }));
  assert.ok(canStand(world, { x: 2.88, y: 5.05 }));
});
test("Beihai link uses a reachable gate landing and stays compatible without preview", () => {
  const entry = park.entities.find((e) => e.target === palace.id)!;
  assert.equal(usesLayeredPalace(palace.id, ""), true);
  assert.equal(usesLayeredPalace(palace.id, "?palace=legacy"), false);
  assert.equal(usesLayeredPalace(park.id, query), false);
  const at = palaceArrival(park.id, entry.id, palace.id, query)!;
  assert.ok(canStand(world, at));
  assert.deepEqual(at, world.navigation!.approaches["back-palace"]);
  assert.deepEqual(palaceArrival(park.id, entry.id, palace.id, ""), at);
  assert.equal(
    palaceArrival(park.id, entry.id, palace.id, "?palace=legacy"),
    undefined,
  );
  assert.equal(
    world.entities.find((e) => e.id === "back-palace")!.target,
    park.id,
  );
});
test("Palace saves retain valid new coordinates and recover old obstructed positions", () => {
  const at = { x: 7.9, y: 6.0 };
  assert.deepEqual(browserSavePosition(palace, at, query), at);
  const blocked = { x: 4.72, y: 8.9 };
  assert.ok(canStand(palace, blocked));
  assert.equal(canStand(world, blocked), false);
  const recovered = browserSavePosition(palace, blocked, query)!;
  assert.notDeepEqual(recovered, blocked);
  assert.ok(canStand(world, recovered));
  assert.equal(browserSavePosition(palace, { x: -1, y: 5 }, query), null);
  assert.deepEqual(
    browserSavePosition(palace, blocked, "?palace=legacy"),
    blocked,
  );
  assert.deepEqual(browserSavePosition(palace, blocked, ""), recovered);
  const courtyardOnly = { x: 5.5, y: 6.75 };
  assert.equal(canStand(palace, courtyardOnly), false);
  assert.ok(canStand(world, courtyardOnly));
  assert.deepEqual(
    browserSavePosition(palace, courtyardOnly, ""),
    courtyardOnly,
  );
  assert.deepEqual(
    browserSavePosition(palace, courtyardOnly, "?palace=legacy"),
    palace.spawn,
  );
});

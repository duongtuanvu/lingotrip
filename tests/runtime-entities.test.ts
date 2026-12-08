import test from "node:test";
import assert from "node:assert/strict";
import {
  RuntimeEntities,
  type RuntimeEntity,
} from "../packages/core/runtime-entities.ts";
import { canStand, route, type World } from "../packages/core/world.ts";
import { worldById } from "../packages/core/content.ts";

const board: RuntimeEntity = {
  id: "dyn:lost-note",
  kind: "object",
  x: 4,
  y: 4,
  asset: "object",
  label: "Lá thư bị thất lạc",
  visible: true,
  solid: true,
  interactive: true,
};
const world: World = {
  ...worldById.get("market")!,
  width: 12,
  height: 12,
  spawn: { x: 1, y: 1 },
  entities: [
    { id: "exit", kind: "portal", x: 11, y: 10, target: "restaurant" },
    { id: "original", kind: "npc", x: 8, y: 8 },
  ],
};
const registry = (id = "beijing", map = world) =>
  new RuntimeEntities(id, map, ["object", "npc"]);

test("an entity uses the same position and visibility in interaction and navigation", () => {
  const r = registry();
  const baseline = structuredClone(world);
  assert.ok(r.spawn(board));
  assert.equal(canStand(r.collisionSurface(), board), false);
  const path = route(
    { ...world, ...r.collisionSurface() },
    { x: 3, y: 4 },
    { x: 5, y: 4 },
  );
  assert.ok(path.length > 0);
  assert.ok(path.every((p) => canStand(r.collisionSurface(), p)));
  assert.equal(r.interactionTargets()[0]?.x, 4);
  assert.ok(r.move(board.id, { x: 5, y: 5 }));
  assert.equal(r.interactionTargets()[0]?.x, 5);
  assert.equal(canStand(r.collisionSurface(), board), true);
  assert.ok(
    r.update(board.id, { visible: false, speech: "Bạn đã tìm thấy lá thư." }),
  );
  assert.deepEqual(r.interactionTargets(), []);
  assert.equal(canStand(r.collisionSurface(), { x: 5, y: 5 }), true);
  assert.ok(r.despawn(board.id));
  assert.equal(r.despawn(board.id), false);
  assert.deepEqual(world, baseline);
});

test("registry rejects ID collisions, bad geometry, unknown assets and blockers near essential points", () => {
  const r = registry();
  assert.ok(r.spawn(board));
  assert.ok(!r.spawn(board));
  assert.ok(!r.spawn({ ...board, id: "original" }));
  assert.ok(
    !r.spawn({
      ...board,
      id: "dyn:invalid",
      asset: "https://example.invalid/object.png",
    }),
  );
  for (const position of [
    { x: Infinity, y: 6 },
    { x: -2, y: 6 },
    { x: 8, y: 8 },
    { x: 11.05, y: 10 },
    { x: 1.25, y: 1 },
  ])
    assert.ok(!r.move(board.id, position));
  assert.ok(!r.spawn({ ...board, id: "dyn:overlap", x: 4.1 }));
  assert.deepEqual(r.get(board.id), board);
  const returned = r.get(board.id)!;
  returned.x = 11;
  assert.equal(r.get(board.id)?.x, 4);
});

test("snapshot round-trip is deterministic and corrupt or cross-journey restores are atomic", () => {
  const r = registry();
  assert.ok(
    r.spawn({
      ...board,
      id: "dyn:z-npc",
      x: 6,
      kind: "npc",
      asset: "npc",
      emotion: "surprised",
    }),
  );
  assert.ok(r.spawn(board));
  const snapshot = JSON.parse(JSON.stringify(r.snapshot()));
  assert.deepEqual(
    snapshot.entities.map((e: RuntimeEntity) => e.id),
    ["dyn:lost-note", "dyn:z-npc"],
  );
  const reload = registry();
  assert.ok(reload.restore(snapshot));
  assert.deepEqual(reload.snapshot(), snapshot);
  for (const wrong of [
    { ...snapshot, version: 2 },
    { ...snapshot, world: "palace" },
    { ...snapshot, entities: [board, board] },
    { ...snapshot, entities: Array.from({ length: 65 }, () => board) },
    { ...snapshot, entities: [{ ...board, x: NaN }] },
  ]) {
    assert.ok(!reload.restore(wrong));
    assert.deepEqual(reload.snapshot(), snapshot);
  }
  assert.ok(!registry("london").restore(snapshot));
});

test("capacity is bounded and invalid UI text is not admitted", () => {
  const r = registry();
  assert.ok(!r.spawn({ ...board, label: "Lá thư\nkhông hợp lệ" }));
  for (let i = 0; i < 64; i++)
    assert.ok(r.spawn({ ...board, id: "dyn:note-" + i, solid: false }));
  assert.ok(!r.spawn({ ...board, id: "dyn:one-too-many", solid: false }));
  assert.equal(r.snapshot().entities.length, 64);
  assert.ok(r.despawn("dyn:note-0"));
  assert.ok(r.spawn({ ...board, id: "dyn:one-too-many", solid: false }));
});

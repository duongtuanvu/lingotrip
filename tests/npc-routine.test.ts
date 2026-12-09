import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import { npcRoutine } from "../packages/core/npc-routine.ts";
import {
  designMarketFloor,
  marketFloorActors,
  marketFloorSurface,
} from "../apps/web/src/market-floor-plan.ts";
import { layerProject } from "../apps/web/src/layered-market.ts";
import { canStand, distance } from "../packages/core/world.ts";
import { RuntimeEntities } from "../packages/core/runtime-entities.ts";
import {
  createMarketNpc,
  marketNpcSaveKey,
  marketWalker,
} from "../apps/web/src/market-npc-routine.ts";

const world = worldById.get("market")!;
const def = {
  work: marketWalker.work,
  rest: marketWalker.rest,
  workMs: 800,
  restMs: 900,
  tilesPerSecond: 1.6,
};
const tick = <T>(advance: (delta: number) => T, times: number) => {
  for (let i = 0; i < times; i++) advance(100);
};

test("schedule follows valid paths in both directions without modifying the map", () => {
  const routine = npcRoutine(world, def)!;
  const copy = JSON.stringify(world);
  assert.equal(routine.view().activity, "working");
  const states = new Set<string>();
  let old = routine.view().at;
  for (let i = 0; i < 120; i++) {
    const next = routine.advance(100);
    assert.ok(canStand(world, next.at));
    assert.ok(distance(next.at, old) < 0.2);
    assert.ok(
      canStand(world, {
        x: (old.x + next.at.x) / 2,
        y: (old.y + next.at.y) / 2,
      }),
    );
    states.add(next.activity);
    old = next.at;
  }
  assert.deepEqual([...states], ["working", "walking", "resting"]);
  assert.equal(JSON.stringify(world), copy);
  assert.equal(npcRoutine(world, { ...def, work: { x: -1, y: 3 } }), undefined);
});

test("paused UI and discarded elapsed time cannot advance a market NPC; a live event takes priority", () => {
  const routine = npcRoutine(world, def)!;
  const initial = routine.view();
  assert.deepEqual(routine.advance(Number.POSITIVE_INFINITY), initial);
  assert.deepEqual(routine.advance(8_000, true), initial);
  assert.deepEqual(routine.advance(60_000), initial);
  tick(routine.advance, 10);
  const walking = routine.view();
  assert.equal(walking.activity, "walking");
  assert.equal(routine.react("market-tasting-opened").activity, "helping");
  assert.deepEqual(routine.view().at, walking.at);
  tick(routine.advance, 31);
  assert.deepEqual(routine.view().at, walking.at);
  tick(routine.advance, 2);
  assert.equal(routine.view().activity, "walking");
});

test("market attendant uses the existing registry, does not block a path, and reacts visibly", () => {
  const registry = new RuntimeEntities("beijing", world, ["npc"]);
  const npc = createMarketNpc(world, registry)!;
  assert.ok(npc);
  const before = registry.get(marketWalker.id)!;
  assert.equal(before.solid, false);
  assert.equal(
    registry
      .collisionSurface()
      .entities.some((row) => row.id === marketWalker.id),
    false,
  );
  tick((delta) => npc.tick(delta, false), 24);
  assert.notEqual(registry.get(marketWalker.id)?.x, before.x);
  assert.ok(npc.tastingOpened());
  assert.equal(registry.get(marketWalker.id)?.emotion, "happy");
  const target = registry
    .interactionTargets()
    .find((row) => row.id === marketWalker.id)!;
  assert.match(npc.talk(target)?.message ?? "", /thẻ mới/);
  assert.equal(createMarketNpc(worldById.get("hutong")!, registry), undefined);
});

test("routine restore resumes exactly, rejects corrupt state and drops stale reactions", () => {
  const routine = npcRoutine(world, def)!;
  tick(routine.advance, 11);
  routine.react("market-tasting-opened");
  tick(routine.advance, 8);
  const saved = routine.snapshot();
  const next = npcRoutine(world, def, saved)!;
  assert.deepEqual(next.snapshot(), saved);
  assert.deepEqual(next.view(), routine.view());
  assert.deepEqual(next.advance(100), routine.advance(100));
  const stale = npcRoutine(world, def, saved, false)!;
  assert.equal(stale.view().activity, "walking");
  assert.deepEqual(stale.view().at, next.view().at);
  assert.equal(
    npcRoutine(world, def, { ...saved, elapsedMs: -1 })!.view().activity,
    "working",
  );
  assert.equal(
    npcRoutine(world, { ...def, workMs: 1600 }, saved)!.snapshot().elapsedMs,
    0,
  );
});

test("local schedule restores registry placement and does not overwrite a newer tab", () => {
  const data = new Map<string, string>();
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  };
  const registry = new RuntimeEntities("beijing", world, ["npc"]);
  const first = createMarketNpc(world, registry, storage)!;
  tick((delta) => first.tick(delta, false), 25);
  assert.ok(first.checkpoint());
  const secondRegistry = new RuntimeEntities("beijing", world, ["npc"]);
  const second = createMarketNpc(world, secondRegistry, storage)!;
  assert.deepEqual(
    secondRegistry.get(marketWalker.id),
    registry.get(marketWalker.id),
  );
  tick((delta) => second.tick(delta, false), 4);
  assert.ok(second.checkpoint());
  const saved = data.get(marketNpcSaveKey);
  first.tick(100, false);
  assert.equal(first.checkpoint(), false);
  assert.equal(data.get(marketNpcSaveKey), saved);
});

test("preview attendant stays in the service area and resumes the new schedule without changing gameplay data", () => {
  const floor = designMarketFloor(world);
  const registry = new RuntimeEntities("beijing", floor, ["npc"]);
  const pocket = new Map<string, string>();
  const storage = {
    getItem: (key: string) => pocket.get(key) ?? null,
    setItem: (key: string, value: string) => pocket.set(key, value),
  };
  const npc = createMarketNpc(
    floor,
    registry,
    storage,
    true,
    marketFloorActors,
  )!;
  const view = () => registry.get(marketWalker.id)!;
  const packing = layerProject(
    floor.entities.find((e) => e.id === "packing-station")!,
  );
  assert.equal(npc.activity(), "working");
  assert.equal(distance(view(), marketFloorActors.work), 0);
  assert.match(view().speech ?? "", /bàn đóng gói/);
  const states = new Set<string>();
  for (let step = 0; step < 120; step++) {
    states.add(npc.activity());
    const before = view();
    npc.tick(100, false);
    const after = view();
    for (const point of [
      after,
      { x: (before.x + after.x) / 2, y: (before.y + after.y) / 2 },
    ]) {
      assert.ok(canStand(floor, point));
      assert.equal(marketFloorSurface(point), "service");
      assert.ok(Math.abs(layerProject(point).x - packing.x) >= 30);
    }
    assert.equal(after.solid, false);
  }
  assert.deepEqual([...states], ["working", "walking", "resting"]);
  assert.equal(npc.tastingOpened(), true);
  assert.match(view().speech ?? "", /thẻ mới/);
  assert.equal(pocket.has(marketNpcSaveKey), false);
  assert.equal(pocket.has(marketNpcSaveKey + ":polish"), true);
  const second = new RuntimeEntities("beijing", floor, ["npc"]);
  const restored = createMarketNpc(
    floor,
    second,
    storage,
    true,
    marketFloorActors,
  )!;
  assert.equal(restored.activity(), "helping");
  assert.deepEqual(second.get(marketWalker.id), view());
});

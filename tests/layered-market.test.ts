import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import { distance } from "../packages/core/world.ts";
import {
  followLayerCamera,
  layerCamera,
  layerProject,
  layerUnproject,
  marketProp,
  usesLayeredMarket,
} from "../apps/web/src/layered-market.ts";

const market = worldById.get("market")!;
test("layered projection is reversible and default market and compatibility flags never change other maps", () => {
  assert.equal(usesLayeredMarket("market", ""), true);
  assert.equal(
    usesLayeredMarket(
      "market",
      "?market=legacy&layered=market&marketLayout=polish",
    ),
    false,
  );
  assert.equal(usesLayeredMarket("market", "?layered=market"), true);
  assert.equal(usesLayeredMarket("hutong", "?layered=market"), false);
  for (const point of [market.spawn, ...market.entities]) {
    assert.ok(distance(layerUnproject(layerProject(point)), point) < 1e-9);
  }
  for (const point of [
    "produce1",
    "fruit-crate",
    "vegetable-crate",
    "dry-goods",
    "market-scale",
    "packing-station",
    "back-hutong",
  ])
    assert.ok(marketProp(point));
});

test("same world footprints sort by projected ground contact and camera can follow both axes", () => {
  const stall = market.entities.find((row) => row.id === "produce1")!;
  const behind = layerProject({ x: stall.x, y: stall.y - 1 });
  const inFront = layerProject({ x: stall.x, y: stall.y + 1 });
  assert.ok(behind.y < layerProject(stall).y);
  assert.ok(inFront.y > layerProject(stall).y);
  const viewport = { width: 345, height: 428 };
  const a = layerCamera(market, viewport, layerProject({ x: 5, y: 5 }));
  const b = layerCamera(market, viewport, layerProject({ x: 9, y: 8 }));
  assert.notEqual(a.x, b.x);
  assert.notEqual(a.y, b.y);
  const extreme = layerCamera(market, viewport, { x: -1e8, y: -1e8 });
  assert.ok(extreme.x >= -market.height * 31 - 40);
  assert.ok(extreme.y >= -120);
});

test("layered camera smooths in elapsed time and settles or snaps without overshoot", () => {
  const initial = { x: -25, y: 180 };
  const target = { x: 144, y: 358 };
  const byFrame = (count: number, delta: number) => {
    let point = initial;
    for (let i = 0; i < count; i++)
      point = followLayerCamera(point, target, delta, false);
    return point;
  };
  assert.ok(distance(byFrame(4, 16), byFrame(2, 32)) < 1e-8);
  assert.deepEqual(followLayerCamera(initial, target, 0, false), initial);
  assert.deepEqual(followLayerCamera(initial, target, 16, true), target);
  assert.deepEqual(byFrame(60, 16), target);
  const afterPause = followLayerCamera(initial, target, 12_000, false);
  assert.ok(initial.x < afterPause.x && afterPause.x < target.x);
  assert.ok(initial.y < afterPause.y && afterPause.y < target.y);
});

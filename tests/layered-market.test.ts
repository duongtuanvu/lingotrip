import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import { distance } from "../packages/core/world.ts";
import {
  layerCamera,
  layerProject,
  layerUnproject,
  marketProp,
  usesLayeredMarket,
} from "../apps/web/src/layered-market.ts";

const market = worldById.get("market")!;
test("layered projection is reversible and market preview never changes other maps or default", () => {
  assert.equal(usesLayeredMarket("market", ""), false);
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

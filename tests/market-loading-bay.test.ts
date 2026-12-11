import assert from "node:assert/strict";
import test from "node:test";
import {
  designMarketFloor,
  marketLoadingBay,
} from "../apps/web/src/market-floor-plan.ts";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, route } from "../packages/core/world.ts";

test("loading stock sits in a single line without moving customer action stations", () => {
  const base = worldById.get("market")!;
  const classic = designMarketFloor(base, "?visual-style=classic");
  const market = designMarketFloor(base, "");
  for (const [id, expected] of Object.entries(marketLoadingBay)) {
    const stock = market.entities.find((e) => e.id === id)!;
    assert.deepEqual({ x: stock.x, y: stock.y }, expected);
    assert.equal(canStand(market, stock), false);
    assert.notDeepEqual(
      classic.entities.find((e) => e.id === id),
      stock,
    );
  }
  const scale = market.navigation!.approaches["market-scale"];
  const pack = market.navigation!.approaches["packing-station"];
  assert.deepEqual(scale, classic.navigation!.approaches["market-scale"]);
  assert.deepEqual(pack, classic.navigation!.approaches["packing-station"]);
  const dest = { x: 19.25, y: 14.45 };
  const final = route(market, pack, dest, 0.11).at(-1) ?? pack;
  assert.ok(distance(dest, final) < 0.12);
});

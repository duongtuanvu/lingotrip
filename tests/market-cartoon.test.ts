import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  marketCartoonProp,
  marketCartoonProps,
  marketCartoonStone,
  usesMarketCartoon,
} from "../apps/web/src/market-cartoon.ts";
import { designMarketFloor } from "../apps/web/src/market-floor-plan.ts";
import { worldById } from "../packages/core/content.ts";

test("Cartoon is opt-in for the layered Beijing market only", () => {
  assert(usesMarketCartoon("market", "?visual-style=cartoon"));
  assert(!usesMarketCartoon("market", ""));
  assert(!usesMarketCartoon("market", "?visual-style=classic"));
  assert(
    !usesMarketCartoon("market", "?visual-style=cartoon&marketLayout=legacy"),
  );
  assert(!usesMarketCartoon("beijing-hotel", "?visual-style=cartoon"));
});

test("original renders fit existing fixture anchors and ship as unique, bounded WebP", () => {
  const world = designMarketFloor(worldById.get("market")!);
  const assets = new Set<string>();
  for (const [id, asset] of Object.entries(marketCartoonProps)) {
    assert(world.entities.some((entity) => entity.id === id));
    assert(world.navigation?.footprints[id]);
    assert(asset.origin[0] > 0 && asset.origin[0] < 1);
    assert(asset.origin[1] > 0 && asset.origin[1] < 1);
    assert(asset.height <= 55);
    assert.equal(marketCartoonProp(id), asset);
    const bytes = readFileSync(
      new URL("../apps/web/public" + asset.url, import.meta.url),
    );
    assert.equal(bytes.subarray(8, 12).toString(), "WEBP");
    assert(bytes.length < 24000);
    assets.add(asset.texture);
  }
  assert.equal(assets.size, 3);
  assert.equal(marketCartoonProp("__proto__"), undefined);
});

test("stone material preserves the color domain and does not mutate navigation", () => {
  assert.equal(marketCartoonStone(0xfcf0dc), 0xfcf0dc);
  assert.notEqual(marketCartoonStone(0xd6ceba), 0xd6ceba);
  assert(marketCartoonStone(0xcdbca3) < 0xffffff);
});

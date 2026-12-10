import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  marketCartoonProp,
  marketCartoonProps,
  marketCartoonStone,
  usesMarketCartoon,
  usesMarketPavingDetail,
} from "../apps/web/src/market-cartoon.ts";
import {
  designMarketFloor,
  marketCartoonNorthEdge,
} from "../apps/web/src/market-floor-plan.ts";
import { marketPavingSeam } from "../apps/web/src/market-paving.ts";
import { worldById } from "../packages/core/content.ts";
import { distance, interactionRoute } from "../packages/core/world.ts";
import {
  marketOrder,
  marketOrderCandidates,
  marketOrderPuzzles,
} from "../packages/language/market-order-catalog.ts";

test("Cartoon is on by default for the layered Beijing market only", () => {
  assert(usesMarketCartoon("market", "?visual-style=cartoon"));
  assert(usesMarketCartoon("market", ""));
  assert(!usesMarketCartoon("market", "?visual-style=classic"));
  assert(!usesMarketCartoon("market", "?visual-style=classic"));
  assert(
    !usesMarketCartoon("market", "?visual-style=cartoon&marketLayout=legacy"),
  );
  assert(!usesMarketCartoon("beijing-hotel", "?visual-style=cartoon"));
});

test("original renders fit existing fixture anchors and ship as unique, bounded WebP", () => {
  const world = designMarketFloor(
    worldById.get("market")!,
    "?visual-style=cartoon",
  );
  const assets = new Set<string>();
  for (const [id, asset] of Object.entries(marketCartoonProps)) {
    assert(world.entities.some((entity) => entity.id === id));
    assert(world.navigation?.footprints[id]);
    assert(asset.origin[0] > 0 && asset.origin[0] < 1);
    assert(asset.origin[1] > 0 && asset.origin[1] < 1);
    assert(asset.height <= (asset.interaction === "none" ? 150 : 55));
    assert.equal(marketCartoonProp(id), asset);
    const bytes = readFileSync(
      new URL("../apps/web/public" + asset.url, import.meta.url),
    );
    assert.equal(bytes.subarray(8, 12).toString(), "WEBP");
    assert(bytes.length < 24000);
    assets.add(asset.texture);
  }
  assert.equal(assets.size, 5);
  assert.equal(marketCartoonProp("__proto__"), undefined);
});

test("stone material preserves the color domain and does not mutate navigation", () => {
  assert.equal(marketCartoonStone(0xfcf0dc), 0xfcf0dc);
  assert.notEqual(marketCartoonStone(0xd6ceba), 0xd6ceba);
  assert(marketCartoonStone(0xcdbca3) < 0xffffff);
});

test("Cartoon north bays align while original foreground anchors and routes remain compatible", () => {
  const base = worldById.get("market")!;
  const original = designMarketFloor(base, "?visual-style=classic");
  const refreshed = designMarketFloor(base, "?visual-style=cartoon");
  assert.equal(marketCartoonNorthEdge.length, 8);
  assert.equal(new Set(marketCartoonNorthEdge.map(({ y }) => y)).size, 1);
  for (const id of original.entities
    .filter(({ kind }) => kind !== "building" && kind !== "fence")
    .map(({ id }) => id)) {
    assert.deepEqual(
      refreshed.entities.find((e) => e.id === id),
      original.entities.find((e) => e.id === id),
    );
  }
  assert.deepEqual(refreshed.spawn, original.spawn);
  assert.deepEqual(refreshed.tiles, original.tiles);
  assert(!refreshed.entities.some(({ id }) => id === "market-street-bike"));
  assert(original.entities.some(({ id }) => id === "market-street-bike"));
});

test("all six order shelves remain reachable from the entry and lead to packing", () => {
  const refreshed = designMarketFloor(
    worldById.get("market")!,
    "?visual-style=cartoon",
  );
  const packing = refreshed.entities.find(
    ({ id }) => id === marketOrder.finish,
  )!;
  assert.equal(marketOrderCandidates.length, 135);
  const shelves = Object.keys(marketOrderPuzzles);
  assert.equal(shelves.length, 6);
  for (const key of shelves) {
    const id = key.split("/")[1];
    const shelf = refreshed.entities.find((entity) => entity.id === id)!;
    const arrival = interactionRoute(refreshed, refreshed.spawn, shelf).at(-1);
    assert(arrival && distance(arrival, shelf) <= 1.12, `Cannot reach ${id}`);
    const finish = interactionRoute(refreshed, arrival, packing).at(-1);
    assert(
      finish && distance(finish, packing) <= 1.12,
      `Cannot pack from ${id}`,
    );
  }
});

test("paving-clarity preview only changes the existing Cartoon market seam", () => {
  assert(!usesMarketPavingDetail("market", ""));
  assert(usesMarketPavingDetail("market", "?market-clarity=paving"));
  assert(
    !usesMarketPavingDetail(
      "market",
      "?market-clarity=paving&visual-style=classic",
    ),
  );
  assert(
    !usesMarketPavingDetail(
      "market",
      "?market-clarity=paving&marketLayout=legacy",
    ),
  );
  assert(!usesMarketPavingDetail("beijing-hotel", "?market-clarity=paving"));
  for (const surface of [
    "aisle",
    "service",
    "stall",
    "neighborhood",
  ] as const) {
    const standard = marketPavingSeam(surface);
    const detailed = marketPavingSeam(surface, true);
    assert.equal(standard.width, 0.55);
    assert(detailed.width > standard.width);
    assert(detailed.opacity > standard.opacity);
    assert.equal(detailed.color, standard.color);
    assert(detailed.width < 1);
  }
});

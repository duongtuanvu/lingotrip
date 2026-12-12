import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import {
  marketArtForEntity,
  marketPlacements,
  marketFloorPlacements,
  marketTextureNames,
} from "../apps/web/src/world-art-registry.ts";
import { designMarketFloor } from "../apps/web/src/market-floor-plan.ts";
import { marketNavigation } from "../apps/web/src/market-navigation.ts";
import { worldById } from "../packages/core/content.ts";
import {
  canStand,
  distance,
  interactionRoute,
} from "../packages/core/world.ts";

test("market visual registry preserves IDs and uses actual cataloged textures backed by world geometry", async () => {
  const world = marketNavigation(worldById.get("market")!);
  const names = marketTextureNames();
  assert.equal(new Set(names).size, names.length);
  for (const name of names) {
    const data = await readFile(
      new URL("../apps/web/public/art/" + name + ".svg", import.meta.url),
      "utf8",
    );
    assert.match(data, /<svg[^>]+viewBox=/);
  }
  for (const id of Object.keys(marketPlacements)) {
    const entity = world.entities.find((item) => item.id === id);
    const art = marketArtForEntity(id)!;
    assert.ok(entity, id);
    assert.ok(art.height > 30 && art.height < 180, id);
    assert.ok(art.origin[1] > 0.8, id);
    assert.ok(art.source, id);
    assert.ok(
      art.contact === "footprint"
        ? world.navigation!.footprints[id]
        : world.navigation!.approaches[id],
      id,
    );
  }
  assert.notEqual(
    marketArtForEntity("seasonal-fruit")?.texture,
    marketArtForEntity("fruit-crate")?.texture,
  );
  assert.equal(marketArtForEntity("back-hutong")?.category, "entrance");
  assert.equal(
    marketArtForEntity("packing-station")?.texture,
    "market-packing-table",
  );
  assert.equal(marketArtForEntity("unknown"), undefined);
});

test("low storage props are backed by the new floor and never leak into the old registry", () => {
  const floor = designMarketFloor(worldById.get("market")!);
  for (const id of Object.keys(marketFloorPlacements)) {
    assert.equal(marketArtForEntity(id), undefined);
    assert.ok(floor.entities.some((e) => e.id === id));
    assert.ok(floor.navigation?.footprints[id]);
    const art = marketArtForEntity(id, true)!;
    assert.equal(art.interaction, "none");
    assert.equal(art.texture, "market-storage-pallet-raster-v1");
    assert.equal(
      marketArtForEntity(id, true, false)?.texture,
      "market-dry-sacks",
    );
    assert.ok(art.height <= 48);
  }
});

test("the new produce cutout keeps the same collision ID and the raster payload stays small", async () => {
  const floor = designMarketFloor(
    worldById.get("market")!,
    "?visual-style=classic",
  );
  const preview = marketArtForEntity("produce1", true)!;
  assert.equal(preview.source, "original-polish-raster");
  assert.equal(preview.contact, "footprint");
  assert.equal(preview.interaction, "none");
  assert.ok(floor.navigation?.footprints.produce1);
  assert.equal(marketArtForEntity("produce1")?.texture, "marketstall");
  const pixels = await readFile(
    new URL(
      "../apps/web/public/art/market/produce-display-v1.webp",
      import.meta.url,
    ),
  );
  assert.equal(pixels.toString("ascii", 8, 12), "WEBP");
  assert.ok(pixels.length < 32 * 1024);
});

test("polished fruit and vegetable shelves keep individual learning hits and their valid footprints", async () => {
  const floor = designMarketFloor(worldById.get("market")!);
  for (const id of ["fruit-crate", "vegetable-crate"]) {
    const texture = marketArtForEntity(id, true)!;
    assert.ok(floor.navigation?.footprints[id]);
    assert.ok(floor.navigation?.approaches[id]);
    assert.equal(texture.source, "original-polish-raster");
    assert.equal(texture.interaction, "body-and-badge");
    assert.notEqual(texture.texture, marketArtForEntity(id)?.texture);
    const webp = await readFile(
      new URL(
        "../apps/web/public/art/market/" + id + "-v1.webp",
        import.meta.url,
      ),
    );
    assert.equal(webp.toString("ascii", 8, 12), "WEBP");
    assert.ok(webp.length < 16 * 1024);
  }
});

test("the Chinese market sign has explicit SVG dimensions and keeps its old approach", async () => {
  const world = designMarketFloor(worldById.get("market")!);
  const art = marketArtForEntity("produce-sign", true)!;
  assert.equal(art.category, "sign");
  assert.equal(art.contact, "approach");
  assert.ok(world.navigation?.approaches["produce-sign"]);
  const svg = await readFile(
    new URL(
      "../apps/web/public/art/market/produce-sign-v1.svg",
      import.meta.url,
    ),
    "utf8",
  );
  assert.match(
    svg,
    /<svg[^>]+width="137"[^>]+height="124"[^>]+viewBox="0 0 137 124"/,
  );
  assert.match(svg, /<title>蔬果区<\/title>/);
  assert.ok(svg.match(/scale\(\.034,-\.034\)/g)?.length === 3);
});

test("the market vendor uses distinct art at a reachable counter, without replacing the legacy entity", async () => {
  const base = worldById.get("market")!;
  const old = base.entities.find((e) => e.id === "sun")!;
  const floor = designMarketFloor(base, "?visual-style=classic");
  const vendor = floor.entities.find((e) => e.id === "sun")!;
  const counter = floor.entities.find((e) => e.id === "produce1")!;
  assert.equal(vendor.kind, "npc");
  assert.equal(vendor.label, old.label);
  assert.equal(vendor.look, old.look);
  assert.notDeepEqual([vendor.x, vendor.y], [old.x, old.y]);
  assert.ok(
    canStand(
      { ...floor, entities: floor.entities.filter((e) => e.id !== vendor.id) },
      vendor,
    ),
  );
  assert.ok(canStand(floor, floor.navigation!.approaches.sun));
  assert.ok(distance(vendor, counter) < 2);
  const stops = interactionRoute(floor, floor.spawn, vendor);
  assert.ok(stops.length);
  assert.ok(distance(stops.at(-1)!, vendor) <= 1.12);
  assert.equal(marketArtForEntity("sun"), undefined);
  assert.equal(marketArtForEntity("sun", true, false), undefined);
  assert.equal(marketArtForEntity("sun", true)?.category, "npc");
  const pixels = await readFile(
    new URL(
      "../apps/web/public/art/chibi/market-fruit-vendor-v1.webp",
      import.meta.url,
    ),
  );
  assert.equal(pixels.toString("ascii", 8, 12), "WEBP");
  assert.ok(pixels.length < 20 * 1024);
});

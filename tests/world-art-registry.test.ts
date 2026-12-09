import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import {
  marketArtForEntity,
  marketPlacements,
  marketTextureNames,
} from "../apps/web/src/world-art-registry.ts";
import { marketNavigation } from "../apps/web/src/market-navigation.ts";
import { worldById } from "../packages/core/content.ts";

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

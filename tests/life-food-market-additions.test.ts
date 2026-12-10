import assert from "node:assert/strict";
import test from "node:test";
import { stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  marketArtForEntity,
  marketFloorRaster,
} from "../apps/web/src/world-art-registry.ts";
import { marketOrderLabels } from "../packages/language/market-order-catalog.ts";
import dining from "../content/learning/dining-phrases.json" with { type: "json" };
import daily from "../content/learning/daily-phrases.json" with { type: "json" };
import {
  lifeFoodMarketAdditions as catalog,
  lifeFoodMarketAdditionCopy as copy,
} from "../packages/core/life-food-market-additions.ts";

test("the two authored additions use verified source words and physical art", async () => {
  const publicDir = join(
    dirname(fileURLToPath(import.meta.url)),
    "../apps/web/public",
  );
  for (const offer of Object.values(catalog)) {
    const noun = [...dining, ...daily].find(
      (row) => row.id === offer.vocabulary,
    );
    assert.equal(noun?.zh, copy[offer.item].zh);
    assert.equal(noun?.pinyin, copy[offer.item].pinyin);
    assert.equal(noun?.point, "market/" + offer.shelf);
    assert.equal(marketOrderLabels.get(offer.vocabulary)?.point, offer.shelf);
    const art = marketArtForEntity(offer.shelf, true);
    const raster = marketFloorRaster[offer.shelf];
    assert.equal(art?.texture, raster.texture);
    assert.equal(art?.interaction, "body-and-badge");
    assert.ok((await stat(join(publicDir, raster.url))).size > 0);
  }
});

test("sales and scale domains remain separate", () => {
  const tomatoes = 2;
  assert.equal(tomatoes * catalog.tomato.unitFen, 300);
  assert.equal(tomatoes * catalog.tomato.gramsPerUnit, 260);
  assert.equal(catalog.tomato.weightPolicy, "simulated-piece");
  const riceUnits = 3;
  assert.equal(riceUnits * catalog.rice.unitFen, 240);
  assert.equal(riceUnits * catalog.rice.gramsPerUnit, 300);
  assert.equal(catalog.rice.weightPolicy, "fixed-gram-increment");
});

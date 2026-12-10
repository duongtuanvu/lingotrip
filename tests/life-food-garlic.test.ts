import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import test from "node:test";
import daily from "../content/learning/daily-phrases.json" with { type: "json" };
import {
  marketArtForEntity,
  marketFloorRaster,
} from "../apps/web/src/world-art-registry.ts";
import {
  lifeFoodGarlic as offer,
  lifeFoodGarlicCopy as copy,
} from "../packages/core/life-food-garlic.ts";

test("garlic has existing source copy and visible physical aromatics art", async () => {
  const term = daily.find(({ id }) => id === offer.vocabulary);
  assert.equal(term?.zh, copy.zh);
  assert.equal(term?.pinyin, copy.pinyin);
  assert.equal(term?.point, "market/" + offer.shelf);
  assert.equal(term?.example, copy.example.zh);
  assert.equal(term?.translation, copy.example.vi);
  assert.equal(copy.measure.zh, "头");
  const art = marketArtForEntity(offer.shelf, true);
  const raster = marketFloorRaster[offer.shelf];
  assert.equal(art?.texture, raster.texture);
  assert.equal(art?.interaction, "body-and-badge");
  assert.ok(
    (await stat(new URL("../apps/web/public" + raster.url, import.meta.url)))
      .size > 0,
  );
  assert.equal(offer.unitFen * 2, 240);
  assert.equal(offer.gramsPerUnit * 2, 90);
  assert.equal(offer.weightPolicy, "simulated-piece");
});

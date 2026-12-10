import assert from "node:assert/strict";
import test from "node:test";
import { lifeFoodFreshOffers } from "../packages/core/life-food-basket-v4.ts";
import { lifeMarketFreshLanguage } from "../packages/core/life-market-fresh-language.ts";

test("a known rendered shelf teaches the correct purchase unit for its actual offer", () => {
  for (const offer of Object.values(lifeFoodFreshOffers)) {
    const learning = lifeMarketFreshLanguage[offer.shelf];
    assert.equal(learning.item, offer.item);
    assert.equal(learning.unit, offer.unit);
    assert.ok(
      learning.example.hanzi.includes(learning.classifier + learning.hanzi),
    );
    assert.ok(
      learning.example.vietnamese.includes(
        learning.unit + " " + learning.vietnamese,
      ),
    );
    assert.match(learning.example.hanzi, /。$/u);
    assert.match(learning.example.vietnamese, /^Tôi muốn mua .*\.$/u);
  }
});

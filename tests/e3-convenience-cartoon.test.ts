import { strict as assert } from "node:assert";
import { test } from "node:test";
import { convenienceCartoonAssets } from "../apps/web/src/convenience-cartoon-assets.ts";
import {
  convenienceFixtureHeight,
  convenienceFurniture,
  usesConvenienceCartoon,
} from "../apps/web/src/convenience-interior.ts";

test("store display is on by default, with local original and legacy overrides", () => {
  assert(usesConvenienceCartoon("convenience", "?visual-style=cartoon"));
  assert(usesConvenienceCartoon("convenience", "?convenienceArt=cartoon"));
  assert(!usesConvenienceCartoon("dongcheng", "?visual-style=cartoon"));
  assert(usesConvenienceCartoon("convenience", ""));
  assert(!usesConvenienceCartoon("convenience", "?visual-style=classic"));
  assert(
    !usesConvenienceCartoon(
      "convenience",
      "?visual-style=cartoon&convenienceArt=original",
    ),
  );
  assert(
    !usesConvenienceCartoon(
      "convenience",
      "?visual-style=cartoon&convenience=legacy",
    ),
  );
});

test("distinct fixture silhouettes preserve dimensions and counter contact", () => {
  for (const [id, art] of Object.entries(convenienceCartoonAssets)) {
    assert.deepEqual(convenienceFurniture.size(id), {
      halfX: art.w / 2,
      halfY: art.d / 2,
    });
    assert(art.parts.some(({ z }) => z === 0));
  }
  for (const id of ["card-reader", "receipt-holder"]) {
    assert.equal(convenienceFixtureHeight(id), 32);
  }
  assert(
    convenienceCartoonAssets["shop-checkout"].parts.some(
      ({ z, h }) => z + h === 32,
    ),
  );
  assert.notDeepEqual(
    convenienceCartoonAssets.shelves.parts,
    convenienceCartoonAssets.shelves2.parts,
  );
});

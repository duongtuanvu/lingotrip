import { strict as assert } from "node:assert";
import { test } from "node:test";
import { dongchengCartoonAssets } from "../apps/web/src/dongcheng-cartoon-assets.ts";
import {
  dongchengFurniture,
  usesDongchengCartoon,
} from "../apps/web/src/dongcheng-street.ts";

test("Dongcheng uses global or local cartoon focus without changing the fallback", () => {
  assert(usesDongchengCartoon("dongcheng", ""));
  assert(!usesDongchengCartoon("dongcheng", "?visual-style=classic"));
  assert(usesDongchengCartoon("dongcheng", "?visual-style=cartoon"));
  assert(usesDongchengCartoon("dongcheng", "?dongchengArt=cartoon"));
  assert(
    !usesDongchengCartoon(
      "dongcheng",
      "?visual-style=cartoon&dongchengArt=original",
    ),
  );
  assert(
    !usesDongchengCartoon(
      "dongcheng",
      "?visual-style=cartoon&dongcheng=legacy",
    ),
  );
  assert(!usesDongchengCartoon("hotel", "?visual-style=cartoon"));
});

test("modern fixtures have ground contact with unchanged footprints", () => {
  for (const [id, parts] of Object.entries(dongchengCartoonAssets)) {
    assert.deepEqual(dongchengFurniture.size(id), {
      halfX: parts.w / 2,
      halfY: parts.d / 2,
    });
    assert(parts.parts.some(({ z }) => z === 0));
  }
  assert.notDeepEqual(
    dongchengCartoonAssets["back-metro"].parts,
    dongchengCartoonAssets["to-hotel"].parts,
  );
});

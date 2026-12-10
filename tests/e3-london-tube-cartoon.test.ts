import { strict as assert } from "node:assert";
import { test } from "node:test";
import { londonTubeCartoonAssets } from "../apps/web/src/london-tube-cartoon-assets.ts";
import {
  londonTubeFurniture,
  usesLondonTubeCartoon,
} from "../apps/web/src/london-tube-platform.ts";

test("London train art is map-limited and always preserves the old renderer override", () => {
  const id = "london-tube";
  assert(usesLondonTubeCartoon(id, ""));
  assert(!usesLondonTubeCartoon(id, "?visual-style=classic"));
  assert(usesLondonTubeCartoon(id, "?visual-style=cartoon"));
  assert(usesLondonTubeCartoon(id, "?londonTubeArt=cartoon"));
  assert(
    !usesLondonTubeCartoon(id, "?visual-style=cartoon&londonTubeArt=original"),
  );
  assert(!usesLondonTubeCartoon(id, "?visual-style=cartoon&londonTube=legacy"));
  assert(!usesLondonTubeCartoon("dongzhimen", "?visual-style=cartoon"));
});

test("Tube props preserve original footprints and have grounded models", () => {
  for (const [id, art] of Object.entries(londonTubeCartoonAssets)) {
    assert.deepEqual(londonTubeFurniture.size(id), {
      halfX: art.w / 2,
      halfY: art.d / 2,
    });
    assert(art.parts.some(({ z }) => z === 0));
  }
});

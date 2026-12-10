import assert from "node:assert/strict";
import test from "node:test";
import { statSync } from "node:fs";
import { londonCafeCartoonAtlas } from "../apps/web/src/london-cafe-cartoon-atlas.ts";
import { usesLondonCafeCartoon } from "../apps/web/src/london-cafe-cartoon.ts";
import {
  londonCafeFurniture,
  londonCafeInterior,
} from "../apps/web/src/london-cafe-interior.ts";
import { worldById } from "../packages/core/content.ts";
import { experiences } from "../packages/core/experiences.ts";

test("London Café is on by default and map-scoped and does not override legacy mode", () => {
  assert.equal(usesLondonCafeCartoon("london-cafe", ""), true);
  assert.equal(
    usesLondonCafeCartoon("london-cafe", "?visual-style=classic"),
    false,
  );
  assert.equal(
    usesLondonCafeCartoon("london-tube", "?visual-style=cartoon"),
    false,
  );
  assert.equal(
    usesLondonCafeCartoon("london-cafe", "?visual-style=cartoon"),
    true,
  );
  assert.equal(
    usesLondonCafeCartoon(
      "london-cafe",
      "?visual-style=cartoon&londonCafe=legacy",
    ),
    false,
  );
});

test("the London Café retains en-GB, Café footprints, existing IDs and the original Tube destination", () => {
  assert.equal(experiences.london.locale, "en-GB");
  const cafe = londonCafeInterior(worldById.get("london-cafe")!);
  assert.equal(
    cafe.entities.find(({ id }) => id === "back-tube")?.target,
    "london-tube",
  );
  assert(cafe.entities.some(({ id }) => id === "sam"));
  let bytes = 0;
  for (const [id, [u, v, w, h]] of Object.entries(londonCafeCartoonAtlas)) {
    assert(cafe.entities.some((e) => e.id === id));
    assert(cafe.navigation?.footprints[id]);
    assert(londonCafeFurniture.size(id));
    assert(u > 0.45 && u < 0.55 && v > 0.55 && v < 0.98 && w > 60 && h > 60);
    bytes += statSync(
      new URL(
        `../apps/web/public/art/london-cafe-cartoon/${id}.webp`,
        import.meta.url,
      ),
    ).size;
  }
  assert.equal(Object.keys(londonCafeCartoonAtlas).length, 3);
  assert(bytes > 1000 && bytes < 90_000);
});

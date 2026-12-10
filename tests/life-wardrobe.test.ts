import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  defaultLifeHair,
  isLifeHairForLook,
  isLifeOutfit,
  lifeHairChoices,
  lifeOutfits,
  lifeWardrobeChoices,
  type LifeWardrobeLook,
} from "../packages/core/life-wardrobe.ts";

test("legacy defaults are base-compatible; cross-base hair falls back without changing outfit", () => {
  assert.deepEqual(lifeWardrobeChoices("traveler-female"), {
    hair: "tied",
    outfit: "casual",
  });
  assert.deepEqual(lifeWardrobeChoices("traveler-male"), {
    hair: "swept",
    outfit: "casual",
  });
  assert.deepEqual(lifeWardrobeChoices("traveler-male", "loose", "office"), {
    hair: "swept",
    outfit: "office",
  });
  assert.equal(defaultLifeHair("traveler-female"), "tied");
  assert.equal(defaultLifeHair("traveler-male"), "swept");
});

test("wardrobe ID validation does not allow foreign, inherited, or untyped selections", () => {
  assert(isLifeHairForLook("traveler-female", "loose"));
  assert(isLifeHairForLook("traveler-male", "cropped"));
  assert.equal(isLifeHairForLook("traveler-female", "swept"), false);
  assert.equal(isLifeHairForLook("traveler-male", 1), false);
  assert.equal(isLifeHairForLook("traveler-female", "constructor"), false);
  assert(isLifeOutfit("office"));
  assert(isLifeOutfit("casual"));
  assert.equal(isLifeOutfit("toString"), false);
  assert.equal(isLifeOutfit(null), false);
});

test("all eight supported choices ship distinct local WebP portraits", () => {
  const distinct = new Set<string>();
  let bytes = 0;
  for (const look of Object.keys(lifeHairChoices) as LifeWardrobeLook[]) {
    const prefix = look === "traveler-female" ? "female" : "male";
    for (const { id } of lifeHairChoices[look]) {
      for (const outfit of Object.keys(lifeOutfits)) {
        const art = readFileSync(
          new URL(
            `../apps/web/public/art/life-wardrobe/${prefix}-${id}-${outfit}.webp`,
            import.meta.url,
          ),
        );
        assert.equal(art.subarray(0, 4).toString(), "RIFF");
        assert.equal(art.subarray(8, 12).toString(), "WEBP");
        distinct.add(createHash("sha256").update(art).digest("hex"));
        bytes += art.length;
      }
    }
  }
  assert.equal(distinct.size, 8);
  assert(bytes < 70_000);
});

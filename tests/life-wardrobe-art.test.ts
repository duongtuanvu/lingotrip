import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  lifeWardrobeArt,
  lifeWardrobeDirections,
} from "../apps/web/src/life-wardrobe-art.ts";
import {
  lifeHairChoices,
  type LifeWardrobeLook,
} from "../packages/core/life-wardrobe.ts";

test("all eight profile combinations resolve to unique, bounded RGBA gameplay sheets", () => {
  const checksum = new Set<string>();
  const keys = new Set<string>();
  for (const look of Object.keys(lifeHairChoices) as LifeWardrobeLook[]) {
    for (const { id } of lifeHairChoices[look]) {
      for (const outfit of ["casual", "office"] as const) {
        const art = lifeWardrobeArt(look, id, outfit);
        const file = readFileSync(
          new URL("../apps/web/public" + art.url, import.meta.url),
        );
        assert.equal(file.toString("ascii", 0, 4), "RIFF");
        assert.equal(file.toString("ascii", 8, 12), "WEBP");
        assert.equal(file.toString("ascii", 12, 16), "VP8X");
        assert.ok(file[20] & 0x10, "alpha flag");
        assert.equal(
          file.readUIntLE(24, 3) + 1,
          art.frameWidth * art.framesPerRow,
        );
        assert.equal(file.readUIntLE(27, 3) + 1, art.frameHeight * art.rows);
        const hd = art.url.includes("/life-wardrobe-walk-hd/");
        assert.equal(
          hd,
          (look === "traveler-female" &&
            id === "tied" &&
            outfit === "office") ||
            (look === "traveler-male" && id === "swept" && outfit === "casual"),
        );
        assert.ok(
          file.byteLength < (hd ? 340_000 : 100_000),
          "bounded individual sheet download",
        );
        assert.deepEqual(
          [art.originX * art.frameWidth, art.originY * art.frameHeight],
          hd ? [96, 232] : [48, 116],
        );
        checksum.add(createHash("sha256").update(file).digest("hex"));
        keys.add(art.key);
      }
    }
  }
  assert.equal(checksum.size, 8);
  assert.equal(keys.size, 8);
  assert.deepEqual(lifeWardrobeDirections, [
    "front",
    "front-diagonal",
    "side",
    "rear-diagonal",
    "rear",
  ]);
});

test("old wardrobe defaults resolve without selecting an incompatible look", () => {
  assert.equal(
    lifeWardrobeArt("traveler-female").key,
    lifeWardrobeArt("traveler-female", "tied", "casual").key,
  );
  assert.equal(
    lifeWardrobeArt("traveler-male", "loose").key,
    lifeWardrobeArt("traveler-male", "swept", "casual").key,
  );
});

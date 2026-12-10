import assert from "node:assert/strict";
import test from "node:test";
import {
  lifeWalkFrame,
  lifeWalkRest,
  resolveLifeWalkArt,
} from "../apps/web/src/life-walk-appearance.ts";
import {
  lifeHairChoices,
  lifeOutfits,
} from "../packages/core/life-wardrobe.ts";

test("only explicit supported Life wardrobe choices resolve, without changing an old save", () => {
  assert.equal(
    resolveLifeWalkArt("traveler-female", undefined, undefined),
    undefined,
  );
  assert.equal(resolveLifeWalkArt("player", "loose", "office"), undefined);
  assert.equal(
    resolveLifeWalkArt("traveler-male", "tied", "casual"),
    undefined,
  );
  assert.equal(
    resolveLifeWalkArt("traveler-female", undefined, "__proto__"),
    undefined,
  );
  assert.equal(
    resolveLifeWalkArt("traveler-female", undefined, "office")?.id,
    "female-tied-office",
  );
  const sheets = new Set();
  for (const [look, choices] of Object.entries(lifeHairChoices))
    for (const { id } of choices)
      for (const outfit of Object.keys(lifeOutfits)) {
        const art = resolveLifeWalkArt(look, id, outfit)!;
        assert.ok(art.url.endsWith(".webp"));
        assert.equal(art.originX, 0.5);
        assert.ok(art.originY > 0.8 && art.originY < 1);
        assert.equal(art.rows, 5);
        assert.equal(art.framesPerRow, 7);
        sheets.add(art.key);
      }
  assert.equal(sheets.size, 8);
});

test("five directional rows support eight headings with mirroring and matching idle frames", () => {
  const art = { framesPerRow: 7, strideMetres: 0.8 };
  const expected = [
    [0, 1, 0, false, "front"],
    [1, 1, 1, false, "front-diagonal-right"],
    [1, 0, 2, false, "side-right"],
    [1, -1, 3, false, "rear-diagonal-right"],
    [0, -1, 4, false, "back"],
    [-1, -1, 3, true, "rear-diagonal-left"],
    [-1, 0, 2, true, "side-left"],
    [-1, 1, 1, true, "front-diagonal-left"],
  ] as const;
  for (const [x, y, row, flip, facing] of expected) {
    const moved = lifeWalkFrame(
      art,
      lifeWalkRest(false),
      { x, y },
      0.08,
      false,
    );
    assert.equal(moved.frame, 7 * row + 1);
    assert.equal(moved.state.flip, flip);
    assert.equal(moved.state.facing, facing);
    const still = lifeWalkFrame(art, moved.state, { x: 0, y: 0 }, 0, false);
    assert.equal(still.frame, 7 * row);
    assert.equal(still.state.facing, facing);
    assert.equal(still.pose, "idle");
  }
});

test("gait advances by distance, wraps, and respects reduced motion", () => {
  const art = { framesPerRow: 7, strideMetres: 0.8 };
  const direction = { x: -1, y: 0 };
  const walk = lifeWalkFrame(art, lifeWalkRest(false), direction, 0.75, false);
  assert.equal(walk.pose, "walk:5");
  const wrapped = lifeWalkFrame(art, walk.state, direction, 0.1, false);
  assert.equal(wrapped.pose, "walk:0");
  const reduced = lifeWalkFrame(art, wrapped.state, { x: 0, y: -1 }, 0.2, true);
  assert.equal(reduced.frame, 28);
  assert.equal(reduced.pose, "idle");
  assert.equal(reduced.state.facing, "back");
  assert.equal(reduced.state.travel, 0);
});

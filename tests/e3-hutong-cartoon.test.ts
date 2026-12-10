import assert from "node:assert/strict";
import test from "node:test";
import {
  hutongCartoonFootprint,
  hutongFurniture,
  hutongLane,
  usesHutongCartoon,
} from "../apps/web/src/hutong-lane.ts";
import { worldById } from "../packages/core/content.ts";

test("Hutong Cartoon is on by default, local and both original paths override it", () => {
  assert(usesHutongCartoon("hutong", "?visual-style=cartoon"));
  assert(usesHutongCartoon("hutong", "?hutongArt=cartoon"));
  assert(usesHutongCartoon("hutong", ""));
  assert(!usesHutongCartoon("hutong", "?visual-style=classic"));
  assert(!usesHutongCartoon("market", "?visual-style=cartoon"));
  assert(!usesHutongCartoon("hutong", "?hutong=legacy&visual-style=cartoon"));
  assert(
    !usesHutongCartoon("hutong", "?hutongArt=original&visual-style=cartoon"),
  );
});

test("Cartoon fronts, restaurant door and planters preserve original footprints", () => {
  const map = hutongLane(worldById.get("hutong")!);
  for (const id of [
    "court",
    "hutong-home",
    "hutong-restaurant-front",
    "dine",
    "garden-pot",
    "hutong-entry-planter",
  ]) {
    assert(map.entities.some((entity) => entity.id === id));
    const shape = hutongCartoonFootprint(id);
    assert(shape);
    assert.deepEqual(shape, hutongFurniture.size(id));
  }
  assert.equal(
    map.entities.find((entity) => entity.id === "dine")?.target,
    "restaurant",
  );
});

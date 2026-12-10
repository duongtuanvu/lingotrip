import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import {
  palaceArrival,
  palaceCartoonFootprint,
  palaceCourtyard,
  palaceFurniture,
  usesPalaceCartoon,
} from "../apps/web/src/palace-courtyard.ts";

test("Cố Cung Cartoon is on by default, map-specific and respects both original and legacy overrides", () => {
  assert(usesPalaceCartoon("palace", "?visual-style=cartoon"));
  assert(usesPalaceCartoon("palace", "?palaceArt=cartoon"));
  assert(usesPalaceCartoon("palace", ""));
  assert(!usesPalaceCartoon("palace", "?visual-style=classic"));
  assert(!usesPalaceCartoon("beihai", "?visual-style=cartoon"));
  assert(!usesPalaceCartoon("palace", "?palace=legacy&visual-style=cartoon"));
  assert(
    !usesPalaceCartoon("palace", "?palaceArt=original&visual-style=cartoon"),
  );
});

test("repainted palace gates, hall and exhibits stay on the same footprints and entry anchors", () => {
  const layout = palaceCourtyard(worldById.get("palace")!);
  for (const id of [
    "palace-gate",
    "back-palace",
    "court-hall-east",
    "court-hall-west",
    "lantern1",
    "ceramics-case",
  ]) {
    assert(layout.entities.some((entity) => entity.id === id));
    assert(palaceCartoonFootprint(id));
    assert.deepEqual(palaceCartoonFootprint(id), palaceFurniture.size(id));
  }
  const style = "?visual-style=cartoon";
  assert.deepEqual(palaceArrival("beihai", "go-palace", "palace", style), {
    x: 7.9,
    y: 11.86,
  });
  assert.equal(
    layout.entities.find((entity) => entity.id === "back-palace")?.target,
    "beihai",
  );
});

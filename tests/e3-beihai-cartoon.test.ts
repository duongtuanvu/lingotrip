import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import {
  beihaiCartoonFootprint,
  beihaiFurniture,
  beihaiPark,
  usesBeihaiCartoon,
} from "../apps/web/src/beihai-park.ts";

test("Beihai Cartoon is on by default, map-specific and respects original/legacy overrides", () => {
  assert(usesBeihaiCartoon("beihai", "?visual-style=cartoon"));
  assert(usesBeihaiCartoon("beihai", "?beihaiArt=cartoon"));
  assert(usesBeihaiCartoon("beihai", ""));
  assert(!usesBeihaiCartoon("beihai", "?visual-style=classic"));
  assert(!usesBeihaiCartoon("palace", "?visual-style=cartoon"));
  assert(
    !usesBeihaiCartoon("beihai", "?beihaiArt=original&visual-style=cartoon"),
  );
  assert(!usesBeihaiCartoon("beihai", "?beihai=legacy&visual-style=cartoon"));
});

test("Bắc Hải's redrawn landmark, tree and waterside props preserve renderer footprints", () => {
  const map = beihaiPark(worldById.get("beihai")!);
  for (const id of [
    "pagoda",
    "park-tree",
    "park-tree2",
    "tree-sample",
    "leisure-bench",
    "weather-shelter",
    "park-boat",
    "boat-pier",
  ]) {
    assert(map.entities.some((entity) => entity.id === id));
    assert(beihaiCartoonFootprint(id));
    assert.deepEqual(beihaiCartoonFootprint(id), beihaiFurniture.size(id));
  }
  assert.deepEqual(map.navigation?.approaches["boat-pier"], { x: 5, y: 7.78 });
  assert.equal(
    map.entities.find((entity) => entity.id === "go-palace")?.target,
    "palace",
  );
});

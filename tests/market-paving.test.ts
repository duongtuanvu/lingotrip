import assert from "node:assert/strict";
import test from "node:test";
import {
  marketSeamOpacity,
  marketSeamRuns,
  marketStone,
} from "../apps/web/src/market-paving.ts";

test("stone tones are stable and distinguish service paving without repetitive stripes", () => {
  const row = Array.from({ length: 20 }, (_, x) => marketStone(x, 4, "aisle"));
  assert.deepEqual(
    row,
    Array.from({ length: 20 }, (_, x) => marketStone(x, 4, "aisle")),
  );
  assert.ok(new Set(row).size >= 3);
  assert.notDeepEqual(row.slice(0, 10), row.slice(4, 14));
  assert.notEqual(marketStone(5, 4, "aisle"), marketStone(5, 4, "service"));
  assert.ok(marketSeamOpacity("aisle") > marketSeamOpacity("stall"));
});

test("paving seams cover every grid edge once, including the outer border", () => {
  const width = 22,
    height = 17;
  const edges = new Set<string>();
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const vertices = [
        [x, y],
        [x + 1, y],
        [x + 1, y + 1],
        [x, y + 1],
      ].map((p) => p.join(","));
      for (const run of marketSeamRuns(x, y, width, height))
        for (let i = 1; i < run.length; i++) {
          const key = [vertices[run[i - 1]], vertices[run[i]]].sort().join("–");
          assert.ok(!edges.has(key), key);
          edges.add(key);
        }
    }
  assert.equal(edges.size, width * (height + 1) + height * (width + 1));
});

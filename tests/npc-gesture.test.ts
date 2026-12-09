import assert from "node:assert/strict";
import test from "node:test";
import {
  marketGreetingFrame,
  marketPackingFrame,
} from "../apps/web/src/npc-walk-art.ts";

test("the market greeting plays three frames once and parks at idle", () => {
  assert.deepEqual(
    [0, 179, 180, 519, 520, 699, 700, 1400].map(marketGreetingFrame),
    [0, 0, 1, 1, 2, 2, undefined, undefined],
  );
});

test("packing holds its last pose instead of restarting during a work window", () => {
  assert.deepEqual(
    [undefined, -2, Number.NaN, 0, 449, 450, 1049, 1050, 1649, 1650, 2499].map(
      marketPackingFrame,
    ),
    [undefined, undefined, undefined, 0, 0, 1, 1, 2, 2, 3, 3],
  );
});

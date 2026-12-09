import assert from "node:assert/strict";
import test from "node:test";
import { marketGreetingFrame } from "../apps/web/src/npc-walk-art.ts";

test("the market greeting plays three frames once and parks at idle", () => {
  assert.deepEqual(
    [0, 179, 180, 519, 520, 699, 700, 1400].map(marketGreetingFrame),
    [0, 0, 1, 1, 2, 2, undefined, undefined],
  );
});

import test from "node:test";
import assert from "node:assert/strict";
import { assertBrowserContentModules } from "../scripts/browser-content-boundary.ts";

test("browser bundling fails closed on the actual legacy sources, including imports with Vite query suffixes", () => {
  for (const src of [
    "content/learning/legacy-seed.json",
    "content/learning/travel-service-phrases.json?default",
    "content/language/legacy-scene-notes.json",
    "packages/core/vocabulary.ts",
  ])
    assert.throws(
      () => assertBrowserContentModules(["/repo/" + src]),
      /Raw language source/,
    );
  assert.doesNotThrow(() =>
    assertBrowserContentModules([
      "/repo/content/language/pilots/hotel-service-note.learner-copy.json",
      "/repo/packages/language/hotel-checkout-work.ts",
    ]),
  );
});

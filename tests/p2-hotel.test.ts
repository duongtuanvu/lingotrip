import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import { hotelPhrases, wordsByPoint } from "../packages/core/vocabulary.ts";
import { distance, route } from "../packages/core/world.ts";
import {
  buildRelease,
  locateRelease,
  releaseInput,
} from "../packages/language/release.ts";
import { verifyCedictPinyin } from "../packages/language/source-validation.ts";

test("hotel adds a reachable learning board and six cited vocabulary cards with authored examples", async () => {
  const world = worldById.get("hotel")!;
  const board = world.entities.find((e) => e.id === "guest-services");
  assert.ok(board);
  assert.equal(board.kind, "object");
  const walk = route(world, world.spawn, board, 1.02);
  assert.ok(distance(walk.at(-1) ?? world.spawn, board) <= 1.12);
  assert.deepEqual(wordsByPoint.get("hotel/guest-services"), [
    "hotel-check-out",
    "hotel-deposit",
    "hotel-breakfast",
    "hotel-store-luggage",
  ]);
  const release = await buildRelease(releaseInput, "2026-12-08T00:00:00Z");
  const entries = new Map(
    locateRelease(release, "zh-Hans-CN", "hotel").map(([id, v]) => [
      id,
      v.record,
    ]),
  );
  assert.ok(entries.size < 48, "old clients can still load the complete scene");
  assert.equal(hotelPhrases.length, 6);
  for (const word of hotelPhrases) {
    const entry = entries.get(word.id + "@1");
    const example = entries.get(word.id + "-example@1");
    assert.equal(entry?.kind, "vocabulary");
    assert.equal(verifyCedictPinyin(entry), "MATCH");
    assert.equal(example?.kind, "example");
    assert.ok(example.payload.text.includes(word.zh));
    assert.equal(example.payload.translationVi, word.translation);
    assert.equal(
      example.sourceRefs.length,
      0,
      "the original examples are not sourced from the dictionary",
    );
  }
});

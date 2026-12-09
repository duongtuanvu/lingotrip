import assert from "node:assert/strict";
import test from "node:test";
import { inventory } from "../scripts/learning-inventory.ts";
import { vocabulary, wordsByPoint } from "../packages/core/vocabulary.ts";

test("the product inventory distinguishes reachable props from NPCs and captured audio from local voice", async () => {
  const report = await inventory();
  assert.equal(report.linkedTerms, vocabulary.length + 4);
  assert.equal(
    report.clickableObjects + report.npcPoints,
    wordsByPoint.size + 9,
  );
  assert.ok(report.clickableObjects >= 23);
  assert.ok(report.topics >= 20);
  assert.ok(report.pinnedPinyin >= 57);
  assert.ok(report.termsWithRecordingReferences <= report.linkedTerms);
  assert.equal(
    report.remainingToTarget.terms,
    Math.max(0, 500 - report.linkedTerms),
  );
});

test("P2 inventory plus the guest room has 504 terms, 159 in-world objects and 20 topics, excluding NPCs and TTS", async () => {
  const report = await inventory();
  assert.equal(report.linkedTerms, 504);
  assert.deepEqual(
    report.scenes.find((row) => row.scene === "hotel-guest-room"),
    { scene: "hotel-guest-room", objects: 9, npcs: 0, words: 9 },
  );
  assert.equal(report.clickableObjects, 159);
  assert.equal(report.topics, 20);
  assert.equal(report.pinnedPinyin + report.composedPinyin, report.linkedTerms);
  assert.deepEqual(report.remainingToTarget, {
    terms: 0,
    objects: 0,
    topics: 0,
  });
  assert.ok(report.termsWithRecordingReferences >= 26);
});

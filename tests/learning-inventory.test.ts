import assert from "node:assert/strict";
import test from "node:test";
import { inventory } from "../scripts/learning-inventory.ts";
import { vocabulary, wordsByPoint } from "../packages/core/vocabulary.ts";

test("the product inventory distinguishes reachable props from NPCs and captured audio from local voice", async () => {
  const report = await inventory();
  assert.equal(report.linkedTerms, vocabulary.length);
  assert.equal(report.clickableObjects + report.npcPoints, wordsByPoint.size);
  assert.ok(report.clickableObjects >= 23);
  assert.ok(report.topics >= 20);
  assert.ok(report.pinnedPinyin >= 57);
  assert.ok(report.termsWithRecordingReferences <= report.linkedTerms);
  assert.equal(
    report.remainingToTarget.terms,
    Math.max(0, 500 - report.linkedTerms),
  );
});

test("P2 release has 500 terms, 150 in-world objects and 20 topics, excluding NPCs and TTS from those counts", async () => {
  const report = await inventory();
  assert.equal(report.linkedTerms, 500);
  assert.equal(report.clickableObjects, 150);
  assert.equal(report.topics, 20);
  assert.equal(report.pinnedPinyin + report.composedPinyin, report.linkedTerms);
  assert.deepEqual(report.remainingToTarget, {
    terms: 0,
    objects: 0,
    topics: 0,
  });
  assert.ok(report.termsWithRecordingReferences >= 26);
});

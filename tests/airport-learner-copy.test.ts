import assert from "node:assert/strict";
import test from "node:test";
import airport from "../content/language/pilots/airport-baggage.learner-copy.json" with { type: "json" };
import { checkLearnerSentences } from "../packages/language/learner-sentences.ts";
import type { Revision } from "../packages/language/model.ts";
import { packsById } from "../packages/language/packs.ts";
import {
  referencedRevisions,
  revisionKey,
} from "../packages/language/quality.ts";
import { validateRevision } from "../packages/language/schema.ts";
import { verifyCedictPinyin } from "../packages/language/source-validation.ts";

test("every airport lesson reference resolves and every teaching field passes sentence checks", () => {
  const records = airport as Revision[];
  assert.equal(records.length, 9);
  const byKey = new Map(records.map((record) => [revisionKey(record), record]));
  assert.equal(byKey.size, records.length);
  for (const record of records) {
    assert.deepEqual(validateRevision(record, packsById), [], record.id);
    assert.deepEqual(checkLearnerSentences(record), [], record.id);
    for (const ref of referencedRevisions(record))
      assert.ok(byKey.has(revisionKey(ref)), revisionKey(ref));
  }
  const dialogue = records.find((r) => r.kind === "dialogue");
  const quiz = records.find((r) => r.kind === "exercise");
  assert.ok(dialogue && quiz);
  assert.equal(
    quiz.payload.answers.find((a) => a.classification === "correct")?.text,
    dialogue.payload.turns[0]?.text,
  );
});

test("only the three airport pinyin fields claim evidence from the pinned CC-CEDICT snapshot", () => {
  const words = (airport as Revision[]).filter((r) => r.kind === "vocabulary");
  assert.equal(words.length, 3);
  for (const word of words) {
    assert.deepEqual(
      word.sourceRefs.map((r) => r.field),
      ["payload.details.pinyin"],
    );
    assert.equal(verifyCedictPinyin(word), "MATCH", word.id);
  }
});

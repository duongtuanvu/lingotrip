import test from "node:test";
import assert from "node:assert/strict";
import { packs, packsById } from "../packages/language/packs.ts";
import { validatePack, validateRevision } from "../packages/language/schema.ts";
import { canTransition } from "../packages/language/lifecycle.ts";
import {
  draftLegacyExample,
  draftLegacyWord,
} from "../packages/language/legacy.ts";
import { vocabulary } from "../packages/core/vocabulary.ts";

test("three independently versioned packs do not infer equivalent exam levels", () => {
  assert.deepEqual(
    packs.map((p) => p.id),
    ["en", "zh", "ko"],
  );
  for (const p of packs) assert.deepEqual(validatePack(p), []);
  assert.deepEqual(packsById.get("zh")?.curricula[0].levels, [
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
  ]);
  assert.equal(packsById.get("en")?.curricula[0].id, "cefr");
  assert.equal(packsById.get("ko")?.curricula[0].id, "kr-standard");
});
test("legacy IDs and examples migrate without assigning a curriculum level or inventing approval", () => {
  for (const w of vocabulary) {
    const r = draftLegacyWord(w),
      ex = draftLegacyExample(w);
    assert.equal(r.id, w.id);
    assert.equal(r.status, "DRAFT");
    assert.equal(r.levelId, null);
    assert.deepEqual(r.sourceRefs, []);
    assert.deepEqual(r.payload.examples, [{ id: ex.id, version: 1 }]);
    assert.deepEqual(validateRevision(r, packsById), []);
    assert.deepEqual(validateRevision(ex, packsById), []);
  }
});
test("reject wrong locale, invalid status, malformed details and illegal publish shortcuts", () => {
  const r = draftLegacyWord(vocabulary[0]);
  assert.deepEqual(
    validateRevision({ ...r, locale: "ko-KR", status: "PASSED" }, packsById),
    ["status", "locale"],
  );
  assert.ok(
    validateRevision(
      { ...r, payload: { ...r.payload, senses: [] } },
      packsById,
    ).includes("payload.senses"),
  );
  assert.equal(canTransition("DRAFT", "PUBLISHED"), false);
  assert.equal(canTransition("AUTO_VALIDATED", "APPROVED"), false);
  assert.equal(canTransition("PUBLISHED", "REVOKED"), true);
  assert.equal(canTransition("REVOKED", "PUBLISHED"), false);
});

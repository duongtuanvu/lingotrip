import assert from "node:assert/strict";
import test from "node:test";
import { releaseInput, buildRelease } from "../packages/language/release.ts";
import { verifyCedictPinyin } from "../packages/language/source-validation.ts";

test("every published pinned reading matches CC-CEDICT and uncited compounds are not treated as verified", async () => {
  const manifest = await buildRelease(releaseInput, "2026-12-08T00:00:00Z");
  const exceptions = new Set(["straight", "how-much", "opening-hours"]);
  let proof = 0;
  for (const { record: term } of manifest.records.values()) {
    if (term.kind !== "vocabulary" || term.locale !== "zh-Hans-CN") continue;
    const result = verifyCedictPinyin(term);
    if (exceptions.has(term.id)) {
      assert.equal(result, "NO_EVIDENCE", term.id);
      exceptions.delete(term.id);
    } else {
      assert.equal(result, "MATCH", term.id);
      proof++;
    }
  }
  assert.ok(proof >= 186);
  assert.equal(exceptions.size, 0);
});

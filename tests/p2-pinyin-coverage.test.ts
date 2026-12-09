import assert from "node:assert/strict";
import test from "node:test";
import { releaseInput, buildRelease } from "../packages/language/release.ts";
import {
  verifyCedictComponents,
  verifyCedictPinyin,
} from "../packages/language/source-validation.ts";

test("every published reading is pinned as an exact entry or verified from attributed components", async () => {
  const manifest = await buildRelease(releaseInput, "2026-12-08T00:00:00Z");
  const exceptions = new Set(["straight", "how-much", "opening-hours"]);
  let proof = 0;
  for (const { record: term } of manifest.records.values()) {
    if (term.kind !== "vocabulary" || term.locale !== "zh-Hans-CN") continue;
    const result = verifyCedictPinyin(term);
    if (exceptions.has(term.id)) {
      assert.equal(result, "NO_EVIDENCE", term.id);
      assert.equal(verifyCedictComponents(term), "MATCH", term.id);
      exceptions.delete(term.id);
    } else {
      assert.equal(result, "MATCH", term.id);
      proof++;
    }
  }
  assert.equal(proof, 501);
  assert.equal(exceptions.size, 0);
});

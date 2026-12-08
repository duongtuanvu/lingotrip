import test from "node:test";
import assert from "node:assert/strict";
import { gradeAnswer, normalizeAnswer } from "../packages/language/grade.ts";
import type { Revision } from "../packages/language/model.ts";
import pilot from "../content/language/pilots/airport-baggage.draft.json" with { type: "json" };
const draft = pilot.find((x) => x.kind === "exercise") as Revision<"exercise">;
test("only grades published exercises and matches exact reviewed variants", () => {
  assert.equal(gradeAnswer(draft, "请问，在哪里取行李？"), null);
  const r = { ...draft, status: "PUBLISHED" as const };
  assert.equal(
    gradeAnswer(r, " 请问,在哪里取行李? ")?.classification,
    "correct",
  );
  assert.equal(
    gradeAnswer(r, "请问，行李在哪里取？")?.classification,
    "alternative",
  );
  assert.equal(
    gradeAnswer(r, "请问，地铁站在哪里？")?.classification,
    "out-of-context",
  );
  assert.equal(gradeAnswer(r, "行李去哪儿拿")?.classification, "unknown");
  assert.equal(gradeAnswer(r, ""), null);
  assert.equal(
    gradeAnswer({ ...r, status: "REVOKED" }, "请问，在哪里取行李？"),
    null,
  );
  assert.notEqual(
    normalizeAnswer("Il est là", "fr"),
    normalizeAnswer("Il est la", "fr"),
  );
});

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import type { Revision } from "../packages/language/model.ts";
import pilot from "../content/language/pilots/airport-baggage.draft.json" with { type: "json" };
import {
  readReviewerRegistry,
  type Reviewer,
} from "../packages/language/gate.ts";
import { validateContent } from "../packages/language/quality.ts";
import {
  prepareWorkbook,
  signWorkbook,
} from "../packages/language/review-workbench.ts";
import { prepareLanguageRelease } from "../packages/language/release-preflight.ts";
const at = "2026-12-08T00:00:00Z";
const draft: Revision<"vocabulary"> = {
  id: "test-release-luggage",
  version: 1,
  kind: "vocabulary",
  language: "en",
  locale: "en-GB",
  curriculumId: "cefr",
  curriculumVersion: "2020",
  levelId: "A1",
  topicIds: ["airport"],
  objectiveIds: ["find-baggage"],
  register: "neutral",
  contextVi: "Synthetic fixture not shipped.",
  status: "DRAFT",
  provenance: "editorial",
  sourceRefs: [
    {
      sourceId: "wordnet",
      sourceVersion: "3.0",
      field: "payload.lemma",
      locator: "Synthetic release test fixture",
    },
  ],
  payload: {
    lemma: "luggage",
    variants: [],
    partOfSpeech: "noun",
    senses: [{ id: "main", meaningVi: "hành lý", contextVi: "Fixture." }],
    pronunciations: [],
    synonyms: [],
    antonyms: [],
    collocations: [],
    examples: [],
  },
};
test("airport preflight returns review errors, no manifest or D1 statements", async () => {
  const r = await prepareLanguageRelease(
    { version: "0.2.0", drafts: pilot as Revision[], reviews: [] },
    at,
  );
  assert.equal(r.status, "BLOCKED");
  assert.equal("statements" in r, false);
  assert.equal("candidate" in r, false);
  if (r.status === "BLOCKED")
    assert.ok(
      r.blockers.some((b) => b.reasons.includes("REVIEW_REQUIRED:linguist")),
    );
});
test("isolated synthetic approval builds an idempotent staging plan; refuses stale approval and never resurrects revoked D1 content", async () => {
  const kp = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"],
  );
  const reviewer: Reviewer = {
    id: "synthetic-release",
    roles: ["linguist", "license"],
    locales: ["en-GB"],
    publicKey: await crypto.subtle.exportKey("jwk", kp.publicKey),
  };
  assert.deepEqual(readReviewerRegistry([reviewer]), [reviewer]);
  assert.throws(
    () =>
      readReviewerRegistry([
        {
          ...reviewer,
          publicKey: { ...reviewer.publicKey, d: "do-not-store" },
        },
      ]),
    /INVALID_PUBLIC_REVIEWER/u,
  );
  const unknown = (await validateContent(draft, { at }))
    .filter((i) => i.status === "UNKNOWN")
    .map((i) => i.validatorId + ":" + i.field);
  const reviews = [];
  for (const role of reviewer.roles) {
    const { workbook } = await prepareWorkbook([draft], reviewer.id, role, at);
    workbook.entries[0].decision = "APPROVE";
    workbook.entries[0].notes = "Synthetic test only";
    workbook.entries[0].covered = role === "linguist" ? unknown : [];
    reviews.push(
      ...(await signWorkbook([draft], workbook, reviewer, kp.privateKey, at)),
    );
  }
  const input = { version: "0.2.0", drafts: [draft], reviews };
  assert.equal(
    (await prepareLanguageRelease(input, at)).status,
    "BLOCKED",
    "Production empty registry cannot accept test keys",
  );
  assert.equal(
    (
      await prepareLanguageRelease(
        {
          ...input,
          drafts: [
            { ...draft, payload: { ...draft.payload, lemma: "baggage" } },
          ],
        },
        at,
        [reviewer],
      )
    ).status,
    "BLOCKED",
  );
  const plan = await prepareLanguageRelease(input, at, [reviewer]);
  assert.ok(plan.status === "READY_FOR_STAGING");
  assert.equal(plan.records, 1);
  assert.equal(plan.candidate.records[0].status, "PUBLISHED");
  assert.equal(draft.status, "DRAFT");
  assert.match(plan.manifestDigest, /^[a-f0-9]{64}$/u);
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("PRAGMA foreign_keys=ON");
    db.exec(readFileSync("migrations/0002_language_architecture.sql", "utf8"));
    const apply = () => {
      db.exec("BEGIN");
      try {
        for (const p of plan.statements) db.prepare(p.sql).run(...p.parameters);
        db.exec("COMMIT");
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    };
    const status = () =>
      db
        .prepare(
          "SELECT status FROM language_content_state WHERE content_id=? AND version=?",
        )
        .get(draft.id, draft.version)?.status;
    apply();
    apply();
    assert.equal(status(), "PUBLISHED");
    assert.equal(
      db.prepare("SELECT COUNT(*) AS n FROM language_content_revisions").get()
        ?.n,
      1,
    );
    db.prepare(
      "UPDATE language_content_state SET status='REVOKED' WHERE content_id=?",
    ).run(draft.id);
    apply();
    assert.equal(status(), "REVOKED");
  } finally {
    db.close();
  }
});

import test from "node:test";
import assert from "node:assert/strict";
import { canonical } from "../packages/language/digest.ts";
import {
  canPublish,
  type Reviewer,
  type SignedReview,
} from "../packages/language/gate.ts";
import { buildRelease, releaseInput } from "../packages/language/release.ts";
import {
  validateContent,
  validatorVersion,
  revisionDigest,
} from "../packages/language/quality.ts";
import type { Revision } from "../packages/language/model.ts";
const now = "2026-12-08T04:00:00Z";
const fixture: Revision<"vocabulary"> = {
  id: "fixture-luggage",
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
  contextVi: "Fixture kỹ thuật, không xuất bản.",
  sourceRefs: [
    {
      sourceId: "wordnet",
      sourceVersion: "3.0",
      field: "payload.lemma",
      locator: "test lexical-form fixture",
    },
  ],
  provenance: "editorial",
  status: "APPROVED",
  payload: {
    lemma: "luggage",
    variants: [],
    partOfSpeech: "noun",
    senses: [{ id: "bag", meaningVi: "hành lý", contextVi: "đi lại" }],
    pronunciations: [],
    synonyms: [],
    antonyms: [],
    collocations: [],
    examples: [],
    details: { language: "en", countability: "uncountable" },
  },
};
test("language fixtures surface specific failures; unsupported semantics stay UNKNOWN", async () => {
  const en: Revision<"example"> = {
    ...fixture,
    kind: "example",
    payload: {
      text: "She are at the airport.",
      translationVi: "Cô ấy đang ở sân bay.",
      vocabulary: [],
    },
  };
  assert.ok(
    (await validateContent(en, { at: now })).some(
      (r) => r.code === "EN_COPULA_AGREEMENT" && r.status === "FAIL",
    ),
  );
  const correct = {
    ...en,
    payload: { ...en.payload, text: "She is at the airport." },
  };
  assert.equal(
    (await validateContent(correct, { at: now })).find(
      (r) => r.validatorId === "grammar",
    )?.status,
    "UNKNOWN",
  );
  const zh: Revision<"vocabulary"> = {
    ...fixture,
    language: "zh",
    locale: "zh-Hans-CN",
    curriculumId: "gf0025",
    curriculumVersion: "2021",
    levelId: "1",
    payload: {
      ...fixture.payload,
      lemma: "行",
      details: { language: "zh", simplified: "行", pinyin: "xíng", tones: [8] },
    },
  };
  assert.ok(
    (await validateContent(zh, { at: now })).some(
      (r) => r.code === "ZH_TONE_RANGE",
    ),
  );
  const ko: Revision<"vocabulary"> = {
    ...fixture,
    language: "ko",
    locale: "ko-KR",
    curriculumId: "kr-standard",
    curriculumVersion: "2020-54",
    levelId: "1",
    payload: {
      ...fixture.payload,
      lemma: "짐",
      details: { language: "ko", hangul: "짐", romanization: "j1m" },
    },
  };
  assert.ok(
    (await validateContent(ko, { at: now })).some(
      (r) => r.code === "KO_ROMANIZATION_FORMAT",
    ),
  );
});
test("rejects forged state, fabricated reviewer, changed digest and unresolved UNKNOWN", async () => {
  assert.equal((await buildRelease(releaseInput, now)).records.size, 0);
  const attempts = { ...fixture, status: "PUBLISHED" as const };
  await assert.rejects(
    buildRelease({ version: "1.0.0", records: [attempts], reviews: [] }, now),
    /REVIEW_REQUIRED/u,
  );
  const key = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"],
  );
  const pub = await crypto.subtle.exportKey("jwk", key.publicKey);
  const reviewer: Reviewer = {
    id: "synthetic-test",
    roles: ["linguist", "license"],
    locales: ["en-GB"],
    publicKey: pub,
  };
  const unknown = (await validateContent(fixture, { at: now }))
    .filter((r) => r.status === "UNKNOWN")
    .map((r) => r.validatorId + ":" + r.field);
  async function signed(
    role: "linguist" | "license",
    covered: string[],
  ): Promise<SignedReview> {
    const body = {
      id: "test-" + role,
      content: { id: fixture.id, version: fixture.version },
      reviewerId: reviewer.id,
      role,
      decision: "APPROVE" as const,
      at: now,
      digest: await revisionDigest(fixture),
      notes: "Synthetic approval fixture; not a human review.",
      rulesVersion: validatorVersion,
      covered,
    };
    const signature = await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      key.privateKey,
      new TextEncoder().encode(canonical(body)),
    );
    return { ...body, signature: Buffer.from(signature).toString("hex") };
  }
  const approval = [
    await signed("linguist", unknown),
    await signed("license", []),
  ];
  assert.equal((await canPublish(fixture, new Map(), approval, now)).ok, false);
  assert.equal(
    (await canPublish(fixture, new Map(), approval, now, [reviewer])).ok,
    true,
  );
  assert.equal(
    (
      await canPublish(
        { ...fixture, payload: { ...fixture.payload, lemma: "baggage" } },
        new Map(),
        approval,
        now,
        [reviewer],
      )
    ).ok,
    false,
  );
  assert.equal(
    (
      await canPublish(
        { ...fixture, status: "REVOKED" },
        new Map(),
        approval,
        now,
        [reviewer],
      )
    ).ok,
    false,
  );
  assert.equal(
    (
      await canPublish(
        fixture,
        new Map(),
        [await signed("linguist", []), approval[1]],
        now,
        [reviewer],
      )
    ).ok,
    false,
  );
  const missing = { ...fixture, sourceRefs: [] };
  assert.ok(
    (
      await canPublish(missing, new Map(), [], now, [reviewer])
    ).reasons.includes("SOURCE_REQUIRED"),
  );
});

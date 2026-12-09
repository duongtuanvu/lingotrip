import test from "node:test";
import assert from "node:assert/strict";
import {
  buildRelease,
  locateRelease,
  releaseInput,
} from "../packages/language/release.ts";
import { validateContent } from "../packages/language/quality.ts";
import pilot from "../content/language/pilots/airport-baggage.draft.json" with { type: "json" };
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
test("a real pinned source only passes the field that it proves", async () => {
  const word = pilot.find((r) => r.id === "luggage") as Revision<"vocabulary">;
  const correct = await validateContent(word, { at: now });
  assert.ok(
    correct.some(
      (r) => r.code === "CEDICT_PINYIN_MATCH" && r.status === "PASS",
    ),
  );
  assert.ok(
    correct.some(
      (r) => r.validatorId === "translation" && r.status === "UNKNOWN",
    ),
  );
  const wrong = {
    ...word,
    payload: {
      ...word.payload,
      details: {
        language: "zh" as const,
        simplified: "行李",
        pinyin: "xìngli",
      },
    },
  };
  assert.ok(
    (await validateContent(wrong, { at: now })).some(
      (r) => r.code === "CEDICT_PINYIN_MISMATCH" && r.status === "FAIL",
    ),
  );
  const citationOnly = {
    ...word,
    sourceRefs: word.sourceRefs.map((x) => ({
      ...x,
      locator: "Unrelated entry",
    })),
  };
  assert.ok(
    !(await validateContent(citationOnly, { at: now })).some(
      (r) => r.code === "CEDICT_PINYIN_MATCH",
    ),
  );
});
test("repository release is usable without semantic evidence or approval", async () => {
  const release = await buildRelease(releaseInput, now);
  assert.equal(
    [...release.records.values()].filter(
      (v) => v.record.kind === "vocabulary" && v.record.locale === "zh-Hans-CN",
    ).length,
    504,
  );
  const airport = locateRelease(release, "zh-Hans-CN", "pek-arrivals");
  assert.ok(airport.some(([, v]) => v.record.id === "luggage"));
  assert.ok(
    airport.some(([, v]) => v.record.id === "airport-find-baggage-dialogue"),
  );
  assert.ok(airport.some(([, v]) => v.record.kind === "exercise"));
  const incomplete = {
    ...fixture,
    status: "PUBLISHED" as const,
    sourceRefs: [],
  };
  assert.equal(
    (await buildRelease({ version: "1.0.0", records: [incomplete] }, now))
      .records.size,
    1,
  );
  await assert.rejects(
    buildRelease(
      { version: "1.0.0", records: [{ ...incomplete, status: "REVOKED" }] },
      now,
    ),
    /NON_PUBLISHED/u,
  );
  await assert.rejects(
    buildRelease(
      {
        version: "1.0.0",
        records: [
          { ...incomplete, payload: { ...incomplete.payload, senses: [] } },
        ],
      },
      now,
    ),
    /INVALID_RELEASE_SCHEMA/u,
  );
});

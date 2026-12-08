import test from "node:test";
import assert from "node:assert/strict";
import type { Revision } from "../packages/language/model.ts";
import {
  assertLearnerSentences,
  checkLearnerSentences,
} from "../packages/language/learner-sentences.ts";
const context = {
  id: "water-example",
  version: 1,
  language: "zh",
  locale: "zh-Hans-CN",
  curriculumId: "gf0025",
  curriculumVersion: "2021",
  levelId: "1",
  topicIds: ["shopping"],
  objectiveIds: ["ask-price"],
  register: "polite" as const,
  contextVi: "Mua đồ uống ở cửa hàng.",
  status: "PUBLISHED" as const,
  provenance: "editorial" as const,
  sourceRefs: [],
};
const example: Revision<"example"> = {
  ...context,
  kind: "example",
  payload: {
    text: "您想买两瓶水吗？",
    translationVi: "Quý khách muốn mua 2 chai nước không?",
    vocabulary: [],
  },
  learnerSentences: [
    {
      field: "payload.text",
      sentence: 1,
      subject: "您",
      predicate: "想买",
      quantities: [{ token: "两", kind: "count", noun: "水", unit: "瓶" }],
    },
    {
      field: "payload.translationVi",
      sentence: 1,
      subject: "Quý khách",
      predicate: "muốn mua",
      quantities: [{ token: "2", kind: "count", noun: "nước", unit: "chai" }],
    },
  ],
};
test("accepts anchored subject and predicate with counted noun and classifier", () => {
  // Structural fixture; matching a translation still needs its own source validation.
  assert.deepEqual(checkLearnerSentences(example), []);
  assert.doesNotThrow(() => assertLearnerSentences([example]));
});
test("rejects missing subject/predicate, uncovered quantities and fragments with placeholders", () => {
  const bad: Revision<"example"> = {
    ...example,
    payload: { ...example.payload, translationVi: "Mua 2 …" },
  };
  const issues = checkLearnerSentences(bad).map((e) => e.code);
  for (const code of [
    "MISSING_TERMINATOR",
    "UNFINISHED_LEARNER_TEXT",
    "SUBJECT_PREDICATE_NOT_IN_SENTENCE",
    "QUANTITY_MISSING_NOUN_OR_UNIT",
    "QUANTITY_UNANNOTATED",
  ])
    assert.ok(issues.includes(code), code);
  assert.throws(
    () => assertLearnerSentences([bad]),
    /LEARNER_SENTENCES_FAILED/u,
  );
});
test("requires all dialogue turns, question, explanation and answer explanations to be anchored separately", () => {
  const dialogue: Revision<"dialogue"> = {
    ...context,
    kind: "dialogue",
    payload: {
      npcRole: "Khách",
      locationId: "pek-arrivals",
      relationship: "Trò chuyện",
      goal: "Chào hỏi",
      contextVi: "Sân bay.",
      turns: [
        {
          speaker: "Khách",
          text: "您好。",
          translationVi: "Xin chào.",
          responses: [],
        },
      ],
      vocabulary: [],
      grammar: [],
      culture: [],
    },
  };
  const exercise: Revision<"exercise"> = {
    ...context,
    kind: "exercise",
    payload: {
      prompt: "Băng chuyền số 3 ở đâu?",
      explanationVi: "Băng chuyền số 3 ở bên phải.",
      answers: [
        {
          text: "Ở bên phải.",
          classification: "correct",
          locale: "vi-VN",
          rationaleVi: "Băng chuyền số 3 nằm bên phải.",
        },
      ],
      prerequisites: [],
    },
    learnerSentences: [
      {
        field: "payload.prompt",
        sentence: 1,
        subject: "Băng chuyền số 3",
        predicate: "ở đâu",
        quantities: [
          { token: "3", kind: "identifier", noun: "Băng chuyền", unit: "số" },
        ],
      },
    ],
  };
  assert.deepEqual(
    checkLearnerSentences(dialogue).map((x) => x.field),
    ["payload.turns.0.text", "payload.turns.0.translationVi"],
  );
  assert.deepEqual(
    checkLearnerSentences(exercise).map((x) => x.field),
    [
      "payload.explanationVi",
      "payload.answers.0.text",
      "payload.answers.0.rationaleVi",
    ],
  );
});

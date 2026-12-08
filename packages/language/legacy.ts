import type { Revision } from "./model.ts";

export type LegacyWord = {
  id: string;
  zh: string;
  pinyin: string;
  vi: string;
  type: string;
  topic: string;
  example: string;
  translation: string;
};
export function draftLegacyWord(w: LegacyWord): Revision<"vocabulary"> {
  return {
    id: w.id,
    version: 1,
    kind: "vocabulary",
    language: "zh",
    locale: "zh-Hans-CN",
    curriculumId: "gf0025",
    curriculumVersion: "2021",
    levelId: null,
    status: "DRAFT",
    topicIds: [],
    objectiveIds: [],
    register: "neutral",
    contextVi: `Chuyển từ kho P2, chủ đề: ${w.topic}. Mức độ và ngữ cảnh cần duyệt.`,
    provenance: "legacy",
    sourceRefs: [],
    payload: {
      lemma: w.zh,
      variants: [],
      partOfSpeech: w.type,
      senses: [
        {
          id: "legacy-sense",
          meaningVi: w.vi,
          contextVi: "Chờ đối chiếu với ngữ cảnh gốc.",
        },
      ],
      pronunciations: [],
      synonyms: [],
      antonyms: [],
      collocations: [],
      examples: [{ id: w.id + "-example", version: 1 }],
      details: { language: "zh", simplified: w.zh, pinyin: w.pinyin },
    },
  };
}
export function draftLegacyExample(w: LegacyWord): Revision<"example"> {
  const context = draftLegacyWord(w);
  return {
    ...context,
    id: context.id + "-example",
    version: context.version,
    kind: "example",
    payload: {
      text: w.example,
      translationVi: w.translation,
      vocabulary: [{ id: context.id, version: context.version }],
    },
  };
}

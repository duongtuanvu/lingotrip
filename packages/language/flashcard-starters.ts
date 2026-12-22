import content from "../../content/language/flashcards/daily-travel-starters.json" with { type: "json" };
import type { Revision } from "./model.ts";

type Topic = keyof typeof content;
type Card = {
  id: string;
  en: string;
  ipa: string;
  ko: string;
  rr: string;
  meaningVi: string;
  meaningEnVi?: string;
  meaningKoVi?: string;
  posEn?: string;
  posKo?: string;
  example?: { en: string; ko: string; vi: string };
};
const contexts: Record<Topic, string> = {
  airport: "Trao đổi tại sân bay, xem thẻ lên máy bay và hỏi nơi nhận hành lý.",
  transport: "Hỏi đường hoặc chọn phương tiện để đến nơi cần tới.",
  hotel: "Trao đổi với lễ tân khi nhận phòng, tìm tiện nghi hoặc xin vật dụng.",
  food: "Chọn món, gọi đồ uống hoặc xin dụng cụ dùng bữa.",
  shopping:
    "Hỏi thông tin sản phẩm, thanh toán hoặc trao đổi hàng tại cửa hàng.",
};
/** Original catalog-only study material. No fictional travel interaction or world. */
export function flashcardStarterRecords(): Revision[] {
  const records: Revision[] = [];
  for (const [topic, rows] of Object.entries(content) as [Topic, Card[]][]) {
    for (const row of rows)
      for (const language of ["en", "ko"] as const) {
        const english = language === "en";
        const id = "flash-" + language + "-" + row.id;
        const exampleId = id + "-example";
        const base = {
          version: 1,
          language,
          locale: english ? "en-GB" : "ko-KR",
          curriculumId: english ? "cefr" : "kr-standard",
          curriculumVersion: english ? "2020" : "2020-54",
          levelId: null,
          topicIds: [topic],
          objectiveIds: [],
          register: "neutral" as const,
          contextVi: contexts[topic],
          status: "PUBLISHED" as const,
          provenance: "ai-draft" as const,
          sourceRefs: [],
        };
        records.push({
          ...base,
          kind: "vocabulary",
          id,
          payload: {
            lemma: english ? row.en : row.ko,
            partOfSpeech: (english ? row.posEn : row.posKo) ?? "Danh từ",
            senses: [
              {
                id: "primary",
                meaningVi:
                  (english ? row.meaningEnVi : row.meaningKoVi) ??
                  row.meaningVi,
                contextVi: contexts[topic],
              },
            ],
            examples: row.example ? [{ id: exampleId, version: 1 }] : [],
            pronunciations: [],
            variants: [],
            synonyms: [],
            antonyms: [],
            collocations: [],
            details: english
              ? { language: "en", ipa: "/" + row.ipa + "/" }
              : { language: "ko", hangul: row.ko, romanization: row.rr },
          },
        });
        if (row.example)
          records.push({
            ...base,
            kind: "example",
            id: exampleId,
            payload: {
              text: row.example[language],
              translationVi: row.example.vi,
              vocabulary: [{ id, version: 1 }],
            },
          });
      }
  }
  return records;
}

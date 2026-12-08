import { londonContent } from "./london-content.ts";
import cedictSnapshot from "../../content/language/sources/cedict-pilot-readings.json" with { type: "json" };
import pilot from "../../content/language/pilots/airport-baggage.learner-copy.json" with { type: "json" };
import { worlds } from "../core/content.ts";
import {
  diningPhrases,
  dailyPhrases,
  hotelPhrases,
  facilitiesPhrases,
  finalTravelPhrases,
  publicPhrases,
  journeyPhrases,
  scenicPhrases,
  transitPhrases,
  travelServicePhrases,
  vocabulary,
  wordsByPoint,
} from "../core/vocabulary.ts";
import { draftLegacyExample, draftLegacyWord } from "./legacy.ts";
import type { Revision } from "./model.ts";
import { packsById } from "./packs.ts";

// Repository-authored content. Preserve IDs and do not invent exam levels.
const contexts = new Map([
  ...finalTravelPhrases.map(
    (word) =>
      [
        word.id,
        "Vận dụng từ vựng trong lớp học, nhà ga, trên phố và khi tham quan.",
      ] as const,
  ),
  ...facilitiesPhrases.map(
    (word) =>
      [
        word.id,
        "Hiểu biển thông báo, gọi hỗ trợ hoặc diễn đạt về cảnh vật, gia đình và đồ vật.",
      ] as const,
  ),
  ...publicPhrases.map(
    (word) =>
      [
        word.id,
        "Làm quen từ cơ bản, đọc biển nhà ga và tham quan công viên hoặc bảo tàng.",
      ] as const,
  ),
  ...journeyPhrases.map(
    (word) =>
      [
        word.id,
        "Hỏi đường, đi lại và giao tiếp trên hành trình qua sân bay, ga và khu phố.",
      ] as const,
  ),
  ...dailyPhrases.map(
    (word) =>
      [
        word.id,
        "Hội thoại và từ vựng khi gọi món, mua đồ hoặc nhờ hỗ trợ ở khách sạn.",
      ] as const,
  ),
  ...travelServicePhrases.map(
    (word) =>
      [
        word.id,
        word.point.startsWith("pek-arrivals/")
          ? "Làm thủ tục bay, hỏi thông tin và nhận hỗ trợ tại sân bay."
          : word.point.startsWith("hotel/")
            ? "Hỏi hoặc đề nghị hỗ trợ về đồ dùng trong phòng khách sạn."
            : "Xem giá và chọn hàng trong cửa hàng tiện lợi.",
      ] as const,
  ),
  ...scenicPhrases.map(
    (word) =>
      [
        word.id,
        "Hỏi thông tin và khám phá khu phố cổ, bảo tàng hoặc công viên.",
      ] as const,
  ),
  ...diningPhrases.map(
    (word) =>
      [
        word.id,
        word.point.startsWith("restaurant/")
          ? "Chọn món, nói về khẩu vị và nhờ phục vụ tại quán ăn."
          : "Chọn trái cây, rau củ, hỏi cân nặng và trả tiền ở chợ.",
      ] as const,
  ),
  ...hotelPhrases.map(
    (word) =>
      [word.id, "Hỏi thông tin và sử dụng dịch vụ tại khách sạn."] as const,
  ),
  ...transitPhrases.map(
    (word) =>
      [
        word.id,
        word.point.startsWith("dongzhimen/")
          ? "Hỏi tuyến tàu, sử dụng thẻ giao thông và di chuyển trong ga metro."
          : "Hỏi đường, sang đường hoặc đón xe tại phố Đông Thành.",
      ] as const,
  ),
]);

const pinnedHeadwords = new Set(cedictSnapshot.rows.map((row) => row.hanzi));
function pinyinSource(hanzi: string): Revision["sourceRefs"] {
  const composition = cedictSnapshot.compoundComponents.find(
    (row) => row.hanzi === hanzi,
  );
  if (!pinnedHeadwords.has(hanzi) && !composition) return [];
  return [
    {
      sourceId: cedictSnapshot.sourceId,
      sourceVersion: cedictSnapshot.version,
      field: "payload.details.pinyin",
      locator: composition
        ? "Components " + composition.components.map((p) => p.hanzi).join("+")
        : "Headword " + hanzi,
    },
  ];
}

export function bundledContent(): Revision[] {
  const records = new Map<string, Revision>();
  const add = (r: Revision) => {
    records.set(r.id, { ...r, status: "PUBLISHED" });
  };
  for (const word of vocabulary) {
    const topic = packsById
      .get("zh")
      ?.topics.find((t) => t.labelVi === word.topic);
    const meta = {
      topicIds: topic ? [topic.id] : [],
      contextVi: "Từ vựng trong hành trình Bắc Kinh.",
    };
    const entry = draftLegacyWord(word);
    const example = draftLegacyExample(word);
    const contextVi = contexts.get(word.id);
    if (contextVi) {
      add({
        ...entry,
        ...meta,
        contextVi,
        provenance: "editorial",
        payload: {
          ...entry.payload,
          senses: entry.payload.senses.map((sense) => ({
            ...sense,
            contextVi,
          })),
        },
        sourceRefs: pinyinSource(word.zh),
      });
      add({ ...example, ...meta, contextVi, provenance: "editorial" });
    } else {
      add({ ...entry, ...meta, sourceRefs: pinyinSource(word.zh) });
      add({ ...example, ...meta });
    }
  }
  // The airport pilot has newer revisions of three existing words.
  for (const r of pilot as Revision[]) add(r);

  for (const world of worlds) {
    const interactions: Revision<"lesson">["payload"]["interactions"] = [];
    for (const entity of world.entities) {
      if (entity.kind !== "npc" && entity.kind !== "object") continue;
      const ids = wordsByPoint.get(world.id + "/" + entity.id);
      if (!ids?.length) continue;
      interactions.push({
        kind: entity.kind,
        sceneId: world.id,
        entityId: entity.id,
        units: ids.map((id) => {
          const word = records.get(id);
          if (!word || word.kind !== "vocabulary")
            throw new Error("MISSING_BUNDLED_WORD:" + id);
          return { id, version: word.version };
        }),
      });
    }
    if (!interactions.length) continue;
    add({
      id: world.id + "-vocabulary",
      version: 1,
      kind: "lesson",
      language: "zh",
      locale: "zh-Hans-CN",
      curriculumId: "gf0025",
      curriculumVersion: "2021",
      levelId: null,
      topicIds: [],
      objectiveIds: [],
      register: "neutral",
      contextVi: "Khám phá từ vựng theo điểm tương tác.",
      status: "PUBLISHED",
      provenance: "editorial",
      sourceRefs: [],
      payload: {
        locationId: world.id,
        units: interactions.flatMap((i) => i.units),
        interactions,
      },
    });
  }
  for (const item of londonContent()) add(item);
  return [...records.values()];
}

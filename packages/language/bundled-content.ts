import pilot from "../../content/language/pilots/airport-baggage.learner-copy.json" with { type: "json" };
import { chinaWorlds } from "../core/content.ts";
import { vocabulary, wordsByPoint } from "../core/vocabulary.ts";
import { draftLegacyExample, draftLegacyWord } from "./legacy.ts";
import type { Revision } from "./model.ts";
import { packsById } from "./packs.ts";

// Repository-authored content. Preserve IDs and do not invent exam levels.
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
    add({ ...draftLegacyWord(word), ...meta });
    add({ ...draftLegacyExample(word), ...meta });
  }
  // The airport pilot has newer revisions of three existing words.
  for (const r of pilot as Revision[]) add(r);

  for (const world of chinaWorlds) {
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
  return [...records.values()];
}

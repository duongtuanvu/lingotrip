import { worldById } from "../packages/core/content.ts";
import { vocabulary } from "../packages/core/vocabulary.ts";
import { revisionKey } from "../packages/language/quality.ts";
import { buildRelease, releaseInput } from "../packages/language/release.ts";
import {
  verifyCedictComponents,
  verifyCedictPinyin,
} from "../packages/language/source-validation.ts";
import type { Revision } from "../packages/language/model.ts";

export async function inventory() {
  const release = await buildRelease(releaseInput, new Date().toISOString());
  const items = [...release.records.values()].map(({ record }) => record);
  const points = new Map<
    string,
    {
      world: string;
      objects: Set<string>;
      npcs: Set<string>;
      words: Set<string>;
    }
  >();
  const linkedWords = new Map<string, Revision<"vocabulary">>();
  for (const lesson of items) {
    if (lesson.kind !== "lesson" || lesson.locale !== "zh-Hans-CN") continue;
    for (const i of lesson.payload.interactions) {
      const world = worldById.get(i.sceneId);
      if (world?.entities.find((e) => e.id === i.entityId)?.kind !== i.kind)
        continue;
      const local = points.get(i.sceneId) ?? {
        world: i.sceneId,
        objects: new Set<string>(),
        npcs: new Set<string>(),
        words: new Set<string>(),
      };
      for (const link of i.units) {
        const term = release.records.get(revisionKey(link))?.record;
        if (term?.kind !== "vocabulary") continue;
        linkedWords.set(term.id, term);
        local.words.add(term.id);
        (i.kind === "object" ? local.objects : local.npcs).add(i.entityId);
      }
      if (local.words.size) points.set(i.sceneId, local);
    }
  }
  const sceneRows = [...points.values()]
    .map((r) => ({
      scene: r.world,
      objects: r.objects.size,
      npcs: r.npcs.size,
      words: r.words.size,
    }))
    .sort((a, b) => a.words - b.words || a.scene.localeCompare(b.scene));
  // Count only recordings explicitly attached to a linked word, never browser TTS.
  const recorded = [...linkedWords.values()].filter((term) =>
    term.payload.pronunciations.some((p) => {
      const candidate = release.records.get(revisionKey(p))?.record;
      return (
        candidate?.kind === "pronunciation" &&
        candidate.payload.audio.some((a) => {
          const file = release.records.get(revisionKey(a))?.record;
          return (
            file?.kind === "audio" && file.payload.speakerLocale === term.locale
          );
        })
      );
    }),
  ).length;
  const topics = new Set(
    vocabulary
      .filter((term) => linkedWords.has(term.id))
      .map((term) => term.topic),
  );
  const objects = sceneRows.reduce((n, row) => n + row.objects, 0);
  return {
    manifest: release.version,
    linkedTerms: linkedWords.size,
    clickableObjects: objects,
    npcPoints: sceneRows.reduce((n, row) => n + row.npcs, 0),
    topics: topics.size,
    pinnedPinyin: [...linkedWords.values()].filter(
      (term) => verifyCedictPinyin(term) === "MATCH",
    ).length,
    composedPinyin: [...linkedWords.values()].filter(
      (term) => verifyCedictComponents(term) === "MATCH",
    ).length,
    termsWithRecordingReferences: recorded,
    remainingToTarget: {
      terms: Math.max(0, 500 - linkedWords.size),
      objects: Math.max(0, 150 - objects),
      topics: Math.max(0, 20 - topics.size),
    },
    scenes: sceneRows,
  };
}

if (process.argv[1] && import.meta.filename === process.argv[1]) {
  console.log(JSON.stringify(await inventory(), null, 2));
}

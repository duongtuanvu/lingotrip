import { chinaWorlds, worlds } from "../packages/core/content.ts";
import { vocabulary, wordsByPoint } from "../packages/core/vocabulary.ts";
import {
  draftLegacyExample,
  draftLegacyWord,
} from "../packages/language/legacy.ts";
import { packsById } from "../packages/language/packs.ts";
import { validateRevision } from "../packages/language/schema.ts";

const drafts = vocabulary.flatMap((w) => [
  draftLegacyWord(w),
  draftLegacyExample(w),
]);
const invalid = drafts.flatMap((r) => {
  const issues = validateRevision(r, packsById);
  return issues.length ? [{ id: r.id, issues }] : [];
});
const inventory = {
  words: vocabulary.length,
  examples: vocabulary.length,
  linkedPoints: wordsByPoint.size,
  worldCount: worlds.length,
  beijingCount: chinaWorlds.length,
  labelsAndMessages: worlds.flatMap((w) =>
    w.entities
      .filter((e) => e.label || e.message)
      .map((e) => ({
        world: w.id,
        entity: e.id,
        kind: e.kind,
        hasLabel: !!e.label,
        hasMessage: !!e.message,
      })),
  ),
  migratedDraftRecords: drafts.length,
  invalid,
  approved: 0,
  published: 0,
};
console.log(
  JSON.stringify(
    process.argv.includes("--drafts") ? { inventory, drafts } : inventory,
    null,
    2,
  ),
);
if (invalid.length) process.exitCode = 1;

import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import notes from "../content/language/legacy-scene-notes.json" with { type: "json" };
import { worlds, worldById } from "../packages/core/content.ts";
import { vocabulary, wordsByPoint } from "../packages/core/vocabulary.ts";
import {
  draftLegacyExample,
  draftLegacyWord,
} from "../packages/language/legacy.ts";
import { buildRelease, releaseInput } from "../packages/language/release.ts";
import { revisionKey, validateContent } from "../packages/language/quality.ts";

const drafts = vocabulary.flatMap((w) => [
  draftLegacyWord(w),
  draftLegacyExample(w),
]);
const byId = new Map(drafts.map((r) => [revisionKey(r), r]));
const issues: Record<string, number> = {};
for (const r of drafts)
  for (const x of await validateContent(r, {
    records: byId,
    at: "2026-12-08T00:00:00Z",
  })) {
    if (x.status !== "PASS") {
      const key = x.status + ":" + x.severity;
      issues[key] = (issues[key] ?? 0) + 1;
    }
  }
assert.equal(new Set(notes.map((n) => n.id)).size, notes.length);
for (const n of notes) {
  assert.equal(n.status, "DRAFT");
  assert.ok(worldById.get(n.scene)?.entities.some((e) => e.id === n.entity));
}
for (const w of worlds)
  assert.ok(
    w.entities.every((e) => !e.message),
    "runtime message leaked in " + w.id,
  );
const files: string[] = [];
for (const e of await readdir("dist", { withFileTypes: true, recursive: true }))
  if (e.isFile()) files.push(e.parentPath + "/" + e.name);
assert.ok(files.length, "build first");
for (const file of files.filter((f) => /\.(js|html|json)$/u.test(f))) {
  const body = await readFile(file, "utf8");
  for (const sentinel of [
    vocabulary[0].example,
    // Do not forbid a common romanization inside unrelated released dialogue.
    // Vite rejects the source module itself even when only one field is used.
    notes.find((n) => n.kind === "npc")!.text,
    "legacy-scene-notes",
    "beijing-vocabulary",
  ])
    assert.ok(!body.includes(sentinel), "legacy content bundled in " + file);
}
const published = await buildRelease(releaseInput, new Date().toISOString());
console.log(
  JSON.stringify(
    {
      scenes: worlds.length,
      linkedPoints: wordsByPoint.size,
      words: vocabulary.length,
      examples: vocabulary.length,
      quarantinedNotes: notes.length,
      draftRevisions: drafts.length,
      issues,
      published: published.records.size,
      bundle: "PASS",
    },
    null,
    2,
  ),
);

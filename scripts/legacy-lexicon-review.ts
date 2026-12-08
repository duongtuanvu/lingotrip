import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { chinaWorlds, worldById } from "../packages/core/content.ts";
import {
  vocabulary,
  wordsById,
  wordsByPoint,
} from "../packages/core/vocabulary.ts";
import {
  draftLegacyExample,
  draftLegacyWord,
} from "../packages/language/legacy.ts";
import { prepareWorkbook } from "../packages/language/review-workbench.ts";
import { buildRelease, releaseInput } from "../packages/language/release.ts";
import pilot from "../content/language/pilots/airport-baggage.draft.json" with { type: "json" };

const [reviewerId, out] = process.argv.slice(2);
if ((reviewerId === undefined) !== (out === undefined))
  throw Error("Usage: legacy-lexicon-review.ts [reviewer-id output.json]");
const now = new Date().toISOString();
// Do not reissue the three terms or examples included in the already-reviewed pilot.
const pilotWords = new Set(
  pilot.filter((r) => r.kind === "vocabulary").map((r) => r.id),
);
const pilotIds = new Set(pilot.map((r) => r.id));
const seen = new Set<string>();
const groups = [];
const drafts = [];
for (const world of chinaWorlds) {
  const points = [];
  for (const [point, ids] of wordsByPoint) {
    const [scene, entity] = point.split("/");
    if (scene !== world.id) continue;
    const target = worldById.get(scene)?.entities.find((e) => e.id === entity);
    assert.ok(target?.label, point);
    const rows = [];
    for (const id of ids) {
      const w = wordsById.get(id);
      assert.ok(w && !seen.has(id), id);
      seen.add(id);
      if (pilotWords.has(id)) continue;
      const records = [draftLegacyWord(w), draftLegacyExample(w)];
      assert.ok(
        records.every((r) => !pilotIds.has(r.id) && r.status === "DRAFT"),
        id,
      );
      drafts.push(...records);
      rows.push({
        id,
        term: w.zh,
        pinyin: w.pinyin,
        type: w.type,
        meaningVi: w.vi,
        example: w.example,
        translation: w.translation,
        topic: w.topic,
      });
    }
    if (rows.length) points.push({ id: entity, label: target.label, rows });
  }
  if (points.length) groups.push({ id: world.id, title: world.title, points });
}
assert.equal(seen.size, vocabulary.length);
assert.equal(drafts.length, 2 * (seen.size - pilotWords.size));
const release = await buildRelease(releaseInput, now);
assert.ok(drafts.every((r) => !release.records.has(r.id + "@" + r.version)));
const packet = await prepareWorkbook(
  drafts,
  reviewerId ?? "unassigned-fixture",
  "linguist",
  now,
);
if (out)
  await writeFile(
    out,
    JSON.stringify(
      {
        format: 1,
        drafts,
        workbook: packet.workbook,
        groups,
        findings: packet.findings,
      },
      null,
      2,
    ) + "\n",
    { flag: "wx", mode: 0o600 },
  );
console.log(
  JSON.stringify(
    {
      sourceWords: seen.size,
      pilotWordsOmitted: pilotWords.size,
      wordsForReview: drafts.length / 2,
      draftRevisions: drafts.length,
      scenes: groups.length,
      points: groups.reduce((n, x) => n + x.points.length, 0),
      unsigned: packet.workbook.entries.length,
      publishedFromPacket: 0,
    },
    null,
    2,
  ),
);

import assert from "node:assert/strict";
import shelfLabels from "../content/language/pilots/market-shelf-labels.learner-copy.json" with { type: "json" };
import hotelNote from "../content/language/pilots/hotel-service-note.learner-copy.json" with { type: "json" };
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { buildRelease, releaseInput } from "../packages/language/release.ts";
const release = await buildRelease(releaseInput, new Date().toISOString());
// The browser uses only the approved offline hotel note, not its source corpus.
const vocabulary = release.records.get(hotelNote.id + "@1")?.record;
const example = release.records.get(hotelNote.id + "-example@1")?.record;
const lesson = release.records.get("hotel-vocabulary@1")?.record;
assert(
  vocabulary?.kind === "vocabulary" &&
    example?.kind === "example" &&
    lesson?.kind === "lesson",
  "Hotel note must still be released",
);
assert(
  vocabulary.payload.examples.some(
    (ref) => ref.id === example.id && ref.version === example.version,
  ),
);
assert(
  lesson.payload.interactions?.some(
    (interaction) =>
      interaction.sceneId === "hotel" &&
      interaction.entityId === "room-assistance" &&
      interaction.units.some(
        (ref) => ref.id === vocabulary.id && ref.version === vocabulary.version,
      ),
  ),
);
assert.equal(hotelNote.example, example.payload.text);
assert.equal(hotelNote.translation, example.payload.translationVi);
// Shelf puzzles can work offline without including the unfiltered source lists.
const market = release.records.get("market-vocabulary@1")?.record;
assert(market?.kind === "lesson");
for (const row of shelfLabels) {
  const term = release.records.get(row.id + "@1")?.record;
  assert(term?.kind === "vocabulary", "Unreleased shelf label " + row.id);
  assert.equal(row.zh, term.payload.lemma);
  assert.equal(row.vi, term.payload.senses[0].meaningVi);
  assert(
    market.payload.interactions?.some(
      (point) =>
        row.point === point.sceneId + "/" + point.entityId &&
        point.units.some(
          (ref) => ref.id === term.id && ref.version === term.version,
        ),
    ),
    "Unreleased shelf " + row.point,
  );
}
for (const { record } of release.records.values()) {
  if (record.kind !== "audio") continue;
  const { assetPath, digest } = record.payload;
  if (
    !/^\/audio\/[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.(mp3|ogg|wav)$/u.test(assetPath)
  )
    throw new Error("INVALID_AUDIO_PATH:" + record.id);
  const bytes = await readFile("apps/web/public" + assetPath);
  if (createHash("sha256").update(bytes).digest("hex") !== digest)
    throw new Error("INVALID_AUDIO_DIGEST:" + record.id);
}
console.log(
  `Language release schema: manifest ${release.version}, ${release.records.size} published revisions`,
);

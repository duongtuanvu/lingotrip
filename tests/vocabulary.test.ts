import test from "node:test";
import assert from "node:assert/strict";
import {
  attachments,
  vocabulary,
  wordsById,
} from "../packages/core/vocabulary.ts";
import { worldById } from "../packages/core/content.ts";
import { updateStudy } from "../apps/web/src/study.ts";
test("word cards use stable, unique IDs and valid interactive scene references", () => {
  assert.equal(wordsById.size, vocabulary.length);
  assert.equal(new Set(vocabulary.map((w) => w.zh)).size, vocabulary.length);
  for (const [entity, id] of Object.entries(attachments)) {
    const [world, target] = entity.split("/");
    assert.ok(
      worldById.get(world)?.entities.some((e) => e.id === target && e.label),
      entity,
    );
    assert.ok(wordsById.has(id), id);
  }
  for (const w of vocabulary) assert.ok(w.example.includes(w.zh), w.id);
});
test("encounters, pinning, self-review and invalid IDs stay distinct", () => {
  const a = updateStudy({}, "luggage", "seen", 5);
  const b = updateStudy(a, "luggage", "save", 6);
  const c = updateStudy(
    updateStudy(b, "luggage", "seen", 9),
    "luggage",
    "known",
    10,
  );
  assert.deepEqual(c.luggage, {
    id: "luggage",
    seen: 2,
    saved: true,
    reviews: 1,
    mastered: true,
    lastSeen: 9,
  });
  assert.equal(updateStudy(c, "invented", "seen", 10), c);
  assert.equal(updateStudy(c, "luggage", "review", 11).luggage.mastered, false);
});

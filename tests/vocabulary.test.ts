import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeWordSearch,
  wordsByPoint,
  vocabulary,
  wordsById,
} from "../packages/core/vocabulary.ts";
import { worldById } from "../packages/core/content.ts";
import { updateStudy } from "../apps/web/src/study.ts";
test("word cards use stable, unique IDs and valid interactive scene references", () => {
  assert.equal(wordsById.size, vocabulary.length);
  assert.equal(new Set(vocabulary.map((w) => w.zh)).size, vocabulary.length);
  const attached = new Set<string>();
  for (const [entity, ids] of wordsByPoint) {
    const [world, target] = entity.split("/");
    assert.ok(
      worldById.get(world)?.entities.some((e) => e.id === target && e.label),
      entity,
    );
    assert.ok(ids.length && ids.length === new Set(ids).size, entity);
    for (const id of ids) {
      assert.ok(wordsById.has(id), id);
      assert.ok(!attached.has(id), id);
      attached.add(id);
    }
  }
  assert.equal(attached.size, vocabulary.length);
  assert.ok(vocabulary.length >= 71);
  assert.ok(new Set(vocabulary.map((w) => w.topic)).size >= 20);
  assert.equal(wordsByPoint.get("pek-arrivals/bags-info")?.[0], "luggage");
  for (const w of vocabulary) assert.ok(w.example.includes(w.zh), w.id);
});
test("encounters, pinning, self-review and invalid IDs stay distinct", () => {
  const allowed = new Set(["luggage"]);
  const a = updateStudy({}, "luggage", "seen", 5, allowed);
  const b = updateStudy(a, "luggage", "save", 6, allowed);
  const c = updateStudy(
    updateStudy(b, "luggage", "seen", 9, allowed),
    "luggage",
    "known",
    10,
    allowed,
  );
  assert.deepEqual(c.luggage, {
    id: "luggage",
    seen: 2,
    saved: true,
    reviews: 1,
    mastered: true,
    lastSeen: 9,
  });
  assert.equal(updateStudy(c, "invented", "seen", 10, allowed), c);
  assert.equal(
    updateStudy(c, "luggage", "review", 11, allowed).luggage.mastered,
    false,
  );
});

test("notebook search handles unaccented Vietnamese, Pinyin and Hanzi", () => {
  assert.equal(normalizeWordSearch("  ĐỒ   UỐNG "), "do uong");
  assert.equal(normalizeWordSearch("hángbān"), "hangban");
  assert.equal(normalizeWordSearch("矿泉水"), "矿泉水");
});

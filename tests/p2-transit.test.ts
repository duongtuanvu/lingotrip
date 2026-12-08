import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import {
  diningPhrases,
  facilitiesPhrases,
  finalTravelPhrases,
  dailyPhrases,
  scenicPhrases,
  publicPhrases,
  journeyPhrases,
  transitPhrases,
  travelServicePhrases,
  vocabulary,
} from "../packages/core/vocabulary.ts";
import { distance, route } from "../packages/core/world.ts";
import {
  buildRelease,
  locatePointRelease,
  releaseInput,
} from "../packages/language/release.ts";
import { verifyCedictPinyin } from "../packages/language/source-validation.ts";

test("new P2 terms have pinned Pinyin and are linked to reachable props", async () => {
  const release = await buildRelease(releaseInput, "2026-12-08T00:00:00Z");
  const anchors = new Map<string, string[]>();
  for (const word of [
    ...transitPhrases,
    ...diningPhrases,
    ...facilitiesPhrases,
    ...finalTravelPhrases,
    ...dailyPhrases,
    ...publicPhrases,
    ...journeyPhrases,
    ...scenicPhrases,
    ...travelServicePhrases,
  ]) {
    assert.equal(
      vocabulary.filter((item) => item.zh === word.zh).length,
      1,
      word.zh,
    );
    const ids = anchors.get(word.point) ?? [];
    ids.push(word.id);
    anchors.set(word.point, ids);
  }
  assert.equal(anchors.size, 139);
  assert.equal(transitPhrases.length, 24);
  assert.equal(diningPhrases.length, 24);
  assert.equal(facilitiesPhrases.length, 63);
  assert.equal(finalTravelPhrases.length, 68);
  assert.equal(dailyPhrases.length, 60);
  assert.equal(publicPhrases.length, 60);
  assert.equal(journeyPhrases.length, 60);
  assert.equal(scenicPhrases.length, 24);
  assert.equal(travelServicePhrases.length, 40);
  for (const [point, ids] of anchors) {
    const [scene, entity] = point.split("/");
    const world = worldById.get(scene)!;
    const prop = world.entities.find((item) => item.id === entity);
    assert.ok(prop && prop.kind === "object", point);
    const path = route(world, world.spawn, prop, 1.02);
    assert.ok(distance(path.at(-1) ?? world.spawn, prop) <= 1.12, point);
    const records = locatePointRelease(release, "zh-Hans-CN", scene, entity);
    assert.deepEqual(
      records
        .filter((r) => r.kind === "vocabulary")
        .map((r) => r.id)
        .sort(),
      [...ids].sort(),
    );
    for (const id of ids) {
      const word = records.find((r) => r.id === id)!;
      const ex = records.find((r) => r.id === id + "-example");
      assert.equal(word.kind, "vocabulary");
      assert.equal(verifyCedictPinyin(word), "MATCH", id);
      assert.ok(
        ex?.kind === "example" && ex.payload.text.includes(word.payload.lemma),
        id,
      );
    }
  }
});

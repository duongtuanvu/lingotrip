import assert from "node:assert/strict";
import test from "node:test";
import {
  referencedRevisions,
  revisionKey,
} from "../packages/language/quality.ts";
import {
  buildRelease,
  locateRelease,
  maxPointRevisions,
  notebookPages,
  releaseInput,
  sceneReleasePages,
} from "../packages/language/release.ts";

test("a large real airport release is readable without dropping words or dangling references", async () => {
  const release = await buildRelease(releaseInput, "2026-12-08T00:00:00Z");
  const full = locateRelease(release, "zh-Hans-CN", "pek-arrivals").map(
    ([, item]) => item.record,
  );
  const pages = sceneReleasePages(release, "zh-Hans-CN", "pek-arrivals");
  assert.ok(full.length > maxPointRevisions);
  assert.ok(pages.length >= 2);
  for (const records of pages) {
    const keys = new Set(records.map(revisionKey));
    assert.equal(records.length, keys.size);
    assert.ok(records.length <= maxPointRevisions);
    for (const r of records)
      for (const ref of referencedRevisions(r))
        assert.ok(keys.has(revisionKey(ref)), r.id + ":" + ref.id);
  }
  const terms = (rows: typeof full) =>
    new Set(rows.filter((r) => r.kind === "vocabulary").map((r) => r.id));
  assert.deepEqual(terms(pages.flat()), terms(full));
  const points = (rows: typeof full) =>
    new Set(
      rows.flatMap((r) =>
        r.kind === "lesson"
          ? r.payload.interactions.map((i) => i.entityId)
          : [],
      ),
    );
  assert.deepEqual(points(pages.flat()), points(full));
  assert.deepEqual(
    sceneReleasePages(release, "zh-Hans-CN", "missing-scene"),
    [],
  );
});

test("the public notebook walks 500 linked terms without storing any learner data", async () => {
  const manifest = await buildRelease(releaseInput, "2026-12-08T00:00:00Z");
  const rows = [...manifest.records.values()].map(({ record }) => record);
  const seed = rows.find((r) => r.kind === "vocabulary");
  const lesson = rows.find((r) => r.kind === "lesson");
  assert.ok(seed?.kind === "vocabulary" && lesson?.kind === "lesson");
  const fake = {
    ...manifest,
    records: new Map<
      typeof seed.id,
      { record: (typeof rows)[number]; digest: string }
    >(),
  };
  const units = [];
  for (let i = 0; i < 500; i++) {
    const term = {
      ...seed,
      id: "unit-test-word-" + i,
      payload: { ...seed.payload, examples: [], pronunciations: [] },
    };
    units.push({ id: term.id, version: term.version });
    fake.records.set(revisionKey(term), { record: term, digest: "test" });
  }
  const record = {
    ...lesson,
    payload: {
      ...lesson.payload,
      units,
      interactions: [{ ...lesson.payload.interactions[0]!, units }],
    },
  };
  fake.records.set(revisionKey(record), { record, digest: "test" });
  const pages = notebookPages(fake, seed.locale);
  assert.ok(pages.length > 10);
  assert.ok(pages.every((page) => page.length <= maxPointRevisions));
  assert.equal(new Set(pages.flat().map((r) => r.id)).size, 500);
});

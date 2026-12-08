import assert from "node:assert/strict";
import test from "node:test";
import {
  buildRelease,
  locatePointRelease,
  locateRelease,
  maxPointRevisions,
  notebookPages,
  releaseInput,
} from "../packages/language/release.ts";
import {
  referencedRevisions,
  revisionKey,
} from "../packages/language/quality.ts";
import type { Revision } from "../packages/language/model.ts";

const locale = "zh-Hans-CN";
const manifest = buildRelease(releaseInput, "2026-12-08T00:00:00Z");
const words = (list: Revision[]) =>
  list.filter((r) => r.kind === "vocabulary").map((r) => r.id);
function checkClosure(list: Revision[]) {
  assert.ok(list.length <= maxPointRevisions);
  const keys = new Set(list.map(revisionKey));
  for (const item of list) {
    assert.equal(item.locale, locale);
    assert.equal(item.status, "PUBLISHED");
    for (const ref of referencedRevisions(item))
      assert.ok(keys.has(revisionKey(ref)));
  }
}

test("all 22 published points preserve their units and do not carry unrelated point metadata", async () => {
  const release = await manifest;
  const points = new Set<string>();
  for (const { record } of release.records.values()) {
    if (record.kind !== "lesson" || record.locale !== locale) continue;
    for (const point of record.payload.interactions) {
      points.add(point.sceneId + "/" + point.entityId);
      const scoped = locatePointRelease(
        release,
        locale,
        point.sceneId,
        point.entityId,
      );
      checkClosure(scoped);
      const keys = new Set(scoped.map(revisionKey));
      for (const ref of point.units) assert.ok(keys.has(revisionKey(ref)));
      for (const r of scoped) {
        if (r.kind === "lesson")
          assert.ok(
            r.payload.interactions.every(
              (i) =>
                i.sceneId === point.sceneId && i.entityId === point.entityId,
            ),
          );
      }
    }
  }
  assert.ok(points.size >= 22);
  assert.deepEqual(
    locatePointRelease(release, locale, "pek-arrivals", "not-a-point"),
    [],
  );
});

test("a world whose aggregate exceeds 48 records still serves each individual point", async () => {
  const release = await manifest;
  const lesson = releaseInput.records.find(
    (r): r is Revision<"lesson"> => r.kind === "lesson" && r.locale === locale,
  )!;
  const allWords = releaseInput.records.filter(
    (r) => r.kind === "vocabulary" && r.locale === locale,
  );
  const extra: Revision<"lesson">[] = [];
  for (let i = 0; i < allWords.length; i += 6) {
    const units = allWords
      .slice(i, i + 6)
      .map(({ id, version }) => ({ id, version }));
    extra.push({
      ...lesson,
      id: "scale-lesson-" + i,
      payload: {
        ...lesson.payload,
        locationId: "scale-test",
        units,
        interactions: [
          {
            kind: "object",
            sceneId: "scale-test",
            entityId: "point-" + i,
            units,
          },
        ],
      },
    });
  }
  // The simulated manifest models an already validated future release. The
  // production pack validator still controls permitted source scene IDs.
  const expanded = { ...release, records: new Map(release.records) };
  for (const record of extra)
    expanded.records.set(revisionKey(record), { record, digest: "test" });
  assert.ok(locateRelease(expanded, locale, "scale-test").length > 48);
  for (const e of extra) {
    const list = locatePointRelease(
      expanded,
      locale,
      "scale-test",
      e.payload.interactions[0].entityId,
    );
    checkClosure(list);
    assert.equal(words(list).length, e.payload.units.length);
  }
});

test("the paginated public notebook catalog keeps linked words and their dependencies", async () => {
  const pages = notebookPages(await manifest, locale);
  assert.ok(pages.length > 1);
  for (const page of pages) checkClosure(page);
  assert.equal(
    new Set(pages.flatMap(words)).size,
    words(releaseInput.records.filter((r) => r.locale === locale)).length,
  );
});

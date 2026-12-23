import candidates from "../../content/language/release-candidates.json" with { type: "json" };
import { attachRecordedPilot } from "./audio-pilot.ts";
import { flashcardStarterRecords } from "./flashcard-starters.ts";
import { bundledContent } from "./bundled-content.ts";
import { packsById } from "./packs.ts";
import { referencedRevisions, revisionDigest, revisionKey } from "./quality.ts";
import { validateRevision } from "./schema.ts";
import type { Revision } from "./model.ts";
export type ReleaseInput = {
  version: string;
  records: Revision[];
};
function assertReleaseCandidate(value: unknown): asserts value is Revision {
  const errors = validateRevision(value, packsById);
  if (errors.length)
    throw new Error("INVALID_CANDIDATE_SCHEMA:" + errors.join(","));
}

const standaloneCards = flashcardStarterRecords();
const standaloneWordIds = new Set(
  standaloneCards.filter((r) => r.kind === "vocabulary").map((r) => r.id),
);

export const releaseInput: ReleaseInput = {
  version: candidates.version,
  records: [
    ...attachRecordedPilot(bundledContent()),
    ...standaloneCards,
    ...candidates.records.map((candidate: unknown) => {
      assertReleaseCandidate(candidate);
      return candidate;
    }),
  ],
};
export async function buildRelease(input: ReleaseInput, at: string) {
  if (!Number.isFinite(Date.parse(at))) throw new Error("INVALID_RELEASE_TIME");
  if (!/^\d+\.\d+\.\d+$/u.test(input.version))
    throw new Error("INVALID_MANIFEST_VERSION");
  const map = new Map(input.records.map((r) => [revisionKey(r), r]));
  if (
    map.size !== input.records.length ||
    new Set(input.records.map((r) => r.id)).size !== input.records.length
  )
    throw new Error("DUPLICATE_RELEASE_ID");
  const approved = new Map<string, { record: Revision; digest: string }>();
  for (const r of input.records) {
    if (r.status !== "PUBLISHED")
      throw new Error("NON_PUBLISHED_MANIFEST_ITEM:" + revisionKey(r));
    const invalid = validateRevision(r, packsById);
    if (invalid.length)
      throw new Error("INVALID_RELEASE_SCHEMA:" + invalid.join(","));
    for (const ref of referencedRevisions(r)) {
      const target = map.get(revisionKey(ref));
      if (target?.status !== "PUBLISHED" || target.locale !== r.locale)
        throw new Error("INVALID_RELEASE_LINK:" + revisionKey(ref));
    }
    approved.set(revisionKey(r), {
      record: r,
      digest: await revisionDigest(r),
    });
  }
  return { version: input.version, records: approved };
}
export function locateRelease(
  release: Awaited<ReturnType<typeof buildRelease>>,
  locale: string,
  scene: string,
) {
  const items = new Map<string, { record: Revision; digest: string }>();
  const visit = (key: string) => {
    if (items.has(key)) return;
    const item = release.records.get(key);
    if (!item || item.record.locale !== locale)
      throw new Error("INVALID_SCENE_CLOSURE");
    items.set(key, item);
    for (const ref of referencedRevisions(item.record)) visit(revisionKey(ref));
  };
  for (const [key, { record }] of release.records)
    if (
      record.kind === "lesson" &&
      record.locale === locale &&
      (record.payload.locationId === scene ||
        record.payload.interactions.some((i) => i.sceneId === scene))
    )
      visit(key);
  return [...items.entries()];
}

export const maxPointRevisions = 48;

/**
 * Return only the units for this entity and their dependencies. Lessons here
 * are response projections, not new source revisions or persisted records.
 */
export function locatePointRelease(
  release: Awaited<ReturnType<typeof buildRelease>>,
  locale: string,
  scene: string,
  entity: string,
): Revision[] {
  const result = new Map<string, Revision>();
  for (const [key, { record }] of release.records) {
    if (record.kind !== "lesson" || record.locale !== locale) continue;
    const interactions = record.payload.interactions.filter(
      (point) => point.sceneId === scene && point.entityId === entity,
    );
    if (!interactions.length) continue;
    const units = new Map(
      interactions.flatMap((point) =>
        point.units.map((ref) => [revisionKey(ref), ref]),
      ),
    );
    for (const ref of record.payload.units) {
      const item = release.records.get(revisionKey(ref))?.record;
      if (
        item?.kind === "exercise" &&
        item.payload.prerequisites.some((p) => units.has(revisionKey(p)))
      )
        units.set(revisionKey(ref), ref);
    }
    const point: Revision<"lesson"> = {
      ...record,
      payload: { ...record.payload, units: [...units.values()], interactions },
    };
    const items = new Map<string, Revision>([[key, point]]);
    const seen = new Set([key]);
    const queue = [...referencedRevisions(point)];
    let valid = true;
    for (let i = 0; i < queue.length; i++) {
      const ref = revisionKey(queue[i]);
      if (seen.has(ref)) continue;
      const item = release.records.get(ref)?.record;
      if (!item || item.locale !== locale || items.size >= maxPointRevisions) {
        valid = false;
        break;
      }
      seen.add(ref);
      items.set(ref, item);
      queue.push(...referencedRevisions(item));
    }
    // A bad or oversized lesson should not hide other lessons at the same point.
    if (
      valid &&
      new Set([...result.keys(), ...items.keys()]).size <= maxPointRevisions
    )
      for (const [id, item] of items) result.set(id, item);
  }
  return [...result.values()];
}

const catalogs = new WeakMap<
  Awaited<ReturnType<typeof buildRelease>>,
  Map<string, Revision[][]>
>();

/**
 * Resolve the public vocabulary catalog once per deployment and locale. The
 * client never sends the learner's list of seen/saved words to the server.
 */
export function notebookPages(
  release: Awaited<ReturnType<typeof buildRelease>>,
  locale: string,
) {
  let byLocale = catalogs.get(release);
  if (!byLocale) catalogs.set(release, (byLocale = new Map()));
  const cached = byLocale.get(locale);
  if (cached) return cached;

  const anchorKeys = new Set<string>();
  // Explicit source-owned flashcard entries need no fabricated map or lesson.
  // Only include items actually present in this validated, published release.
  for (const [key, { record }] of release.records) {
    if (
      record.locale === locale &&
      record.kind === "vocabulary" &&
      standaloneWordIds.has(record.id)
    )
      anchorKeys.add(key);
  }
  for (const { record } of release.records.values()) {
    if (record.kind !== "lesson" || record.locale !== locale) continue;
    for (const point of record.payload.interactions)
      for (const unit of point.units) {
        const key = revisionKey(unit);
        if (release.records.get(key)?.record.kind === "vocabulary")
          anchorKeys.add(key);
      }
  }

  const pages: Revision[][] = [];
  let page = new Map<string, Revision>();
  for (const start of [...anchorKeys].sort()) {
    const group = new Map<string, Revision>();
    const pending = [start];
    for (let i = 0; i < pending.length; i++) {
      const key = pending[i];
      if (group.has(key)) continue;
      const item = release.records.get(key)?.record;
      if (!item || item.locale !== locale || group.size >= maxPointRevisions)
        break;
      group.set(key, item);
      pending.push(...referencedRevisions(item).map(revisionKey));
    }
    if (pending.some((key) => !group.has(key))) continue;
    if (new Set([...page.keys(), ...group.keys()]).size > maxPointRevisions) {
      pages.push([...page.values()]);
      page = new Map();
    }
    for (const [key, item] of group) page.set(key, item);
  }
  if (page.size) pages.push([...page.values()]);
  byLocale.set(locale, pages);
  return pages;
}

const scenePagesByRelease = new WeakMap<
  Awaited<ReturnType<typeof buildRelease>>,
  Map<string, Revision[][]>
>();

/**
 * Big scene payloads must remain bounded while keeping each hotspot and its
 * linked cards together. Small scenes keep their original response.
 */
export function sceneReleasePages(
  release: Awaited<ReturnType<typeof buildRelease>>,
  locale: string,
  scene: string,
): Revision[][] {
  const key = locale + "/" + scene;
  let byScene = scenePagesByRelease.get(release);
  if (!byScene) scenePagesByRelease.set(release, (byScene = new Map()));
  const cached = byScene.get(key);
  if (cached) return cached;
  const full = locateRelease(release, locale, scene);
  if (!full.length) return [];
  if (full.length <= maxPointRevisions) {
    const page = [full.map(([, value]) => value.record)];
    byScene.set(key, page);
    return page;
  }
  const ids = new Set<string>();
  for (const [, { record }] of full) {
    if (record.kind !== "lesson") continue;
    for (const point of record.payload.interactions)
      if (point.sceneId === scene) ids.add(point.entityId);
  }
  const pages: Revision[][] = [];
  let page = new Map<string, Revision>();
  for (const id of ids) {
    const group = locatePointRelease(release, locale, scene, id);
    if (
      new Set([...page.keys(), ...group.map(revisionKey)]).size >
      maxPointRevisions
    ) {
      pages.push([...page.values()]);
      page = new Map();
    }
    for (const current of group) {
      const key = revisionKey(current);
      const prior = page.get(key);
      if (current.kind === "lesson" && prior?.kind === "lesson")
        page.set(key, {
          ...current,
          payload: {
            ...current.payload,
            interactions: [
              ...prior.payload.interactions,
              ...current.payload.interactions,
            ],
            units: [
              ...new Map(
                [...prior.payload.units, ...current.payload.units].map((u) => [
                  revisionKey(u),
                  u,
                ]),
              ).values(),
            ],
          },
        });
      else page.set(key, current);
    }
  }
  if (page.size) pages.push([...page.values()]);
  byScene.set(key, pages);
  return pages;
}

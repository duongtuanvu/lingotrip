import candidates from "../../content/language/release-candidates.json" with { type: "json" };
import { bundledContent } from "./bundled-content.ts";
import { packsById } from "./packs.ts";
import { referencedRevisions, revisionDigest, revisionKey } from "./quality.ts";
import { validateRevision } from "./schema.ts";
import type { Revision } from "./model.ts";
export type ReleaseInput = {
  version: string;
  records: Revision[];
};
export const releaseInput: ReleaseInput = {
  version: candidates.version,
  records: [...bundledContent(), ...candidates.records],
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

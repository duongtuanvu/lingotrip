import { canonical, sha256 } from "./digest.ts";
import {
  authenticReview,
  canPublish,
  trustedReviewers,
  type Reviewer,
  type SignedReview,
} from "./gate.ts";
import type { Revision } from "./model.ts";
import { packsById } from "./packs.ts";
import { referencedRevisions, revisionDigest, revisionKey } from "./quality.ts";
import { buildRelease, locateRelease, type ReleaseInput } from "./release.ts";
import { validateRevision } from "./schema.ts";

export type BoundStatement = { sql: string; parameters: (string | number)[] };
type Block = { key: string; reasons: string[] };
export async function prepareLanguageRelease(
  input: { version: string; drafts: Revision[]; reviews: SignedReview[] },
  at: string,
  reviewers: readonly Reviewer[] = trustedReviewers,
) {
  const blockers: Block[] = [];
  if (
    !/^\d+\.\d+\.\d+$/u.test(input.version) ||
    !Number.isFinite(Date.parse(at)) ||
    !Array.isArray(input.drafts) ||
    !input.drafts.length ||
    input.drafts.length > 300 ||
    !Array.isArray(input.reviews) ||
    input.reviews.length > 1500
  )
    throw new Error("INVALID_RELEASE_INPUT");
  const draftMap = new Map<string, Revision>(),
    ids = new Set<string>();
  for (const r of input.drafts) {
    const errors = validateRevision(r, packsById);
    if (errors.length) {
      blockers.push({
        key: typeof r?.id === "string" ? r.id : "?",
        reasons: errors.map((x) => "SCHEMA:" + x),
      });
      continue;
    }
    const key = revisionKey(r);
    if (ids.has(r.id))
      blockers.push({ key, reasons: ["DUPLICATE_RELEASE_ID"] });
    else if (!["DRAFT", "HUMAN_REVIEW_REQUIRED", "APPROVED"].includes(r.status))
      blockers.push({ key, reasons: ["REVISION_STATE_NOT_ELIGIBLE"] });
    else {
      ids.add(r.id);
      draftMap.set(key, r);
    }
  }
  if (blockers.length) return { status: "BLOCKED" as const, blockers };
  // This is a proposed manifest only. The same signature and validation gates
  // run before a candidate is written. No database or live state is changed.
  const records = [...draftMap.values()].map((r) => ({
    ...r,
    status: "PUBLISHED" as const,
  }));
  const map = new Map(records.map((r) => [revisionKey(r), r]));
  const valid: SignedReview[] = [];
  const receiptIds = new Set<string>();
  for (const rv of input.reviews) {
    const matching = rv?.content && map.get(revisionKey(rv.content));
    if (
      !matching ||
      typeof rv.id !== "string" ||
      receiptIds.has(rv.id) ||
      !Array.isArray(rv.covered) ||
      typeof rv.notes !== "string" ||
      !["APPROVE", "REJECT"].includes(rv.decision) ||
      Date.parse(rv.at) > Date.parse(at) ||
      !(await authenticReview(
        rv,
        matching,
        await revisionDigest(matching),
        reviewers,
      ))
    ) {
      blockers.push({
        key: matching ? revisionKey(matching) : "unmatched-review",
        reasons: ["INVALID_OR_STALE_RECEIPT"],
      });
      continue;
    }
    receiptIds.add(rv.id);
    valid.push(rv);
  }
  for (const r of records) {
    const result = await canPublish(r, map, valid, at, reviewers);
    if (!result.ok)
      blockers.push({ key: revisionKey(r), reasons: result.reasons });
    if (
      referencedRevisions(r).some(
        (ref) => map.get(revisionKey(ref))?.locale !== r.locale,
      )
    )
      blockers.push({
        key: revisionKey(r),
        reasons: ["MISSING_OR_CROSS_LOCALE_DEPENDENCY"],
      });
  }
  if (blockers.length) return { status: "BLOCKED" as const, blockers };
  const candidate: ReleaseInput = {
    version: input.version,
    records,
    reviews: valid,
  };
  const release = await buildRelease(candidate, at, reviewers);
  for (const r of records)
    if (r.kind === "lesson") {
      const scenes = new Set([
        r.payload.locationId,
        ...r.payload.interactions.map((s) => s.sceneId),
      ]);
      for (const scene of scenes)
        if (locateRelease(release, r.locale, scene).length > 48)
          blockers.push({
            key: revisionKey(r),
            reasons: ["SCENE_RELEASE_TOO_LARGE"],
          });
    }
  if (blockers.length) return { status: "BLOCKED" as const, blockers };
  const statements: BoundStatement[] = [];
  const installedPacks = new Set<string>();
  for (const [, item] of release.records) {
    const r = item.record,
      pack = packsById.get(r.language)!;
    const packKey = pack.id + "@" + pack.version;
    if (!installedPacks.has(packKey)) {
      statements.push({
        sql: "INSERT INTO language_packs(pack_id,pack_version,metadata_json) VALUES(?,?,?) ON CONFLICT(pack_id,pack_version) DO NOTHING",
        parameters: [pack.id, pack.version, canonical(pack)],
      });
      installedPacks.add(packKey);
    }
    // Never update an immutable existing revision. A mismatched digest will
    // not become visible even if a publish plan is retried.
    statements.push({
      sql: "INSERT INTO language_content_revisions(content_id,version,pack_id,pack_version,kind,body_json,digest) VALUES(?,?,?,?,?,?,?) ON CONFLICT(content_id,version) DO NOTHING",
      parameters: [
        r.id,
        r.version,
        pack.id,
        pack.version,
        r.kind,
        canonical(r),
        item.digest,
      ],
    });
    // Do not resurrect a revoked, deprecated, or rejected revision.
    statements.push({
      sql: "INSERT INTO language_content_state(content_id,version,status) SELECT content_id,version,'PUBLISHED' FROM language_content_revisions WHERE content_id=? AND version=? AND digest=? ON CONFLICT(content_id,version) DO UPDATE SET status='PUBLISHED' WHERE language_content_state.status IN ('DRAFT','HUMAN_REVIEW_REQUIRED','APPROVED','PUBLISHED')",
      parameters: [r.id, r.version, item.digest],
    });
  }
  return {
    status: "READY_FOR_STAGING" as const,
    manifestDigest: await sha256(canonical(candidate)),
    candidate,
    statements,
    records: release.records.size,
  };
}

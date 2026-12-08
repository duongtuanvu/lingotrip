import type { Revision } from "./model.ts";
import {
  referencedRevisions,
  revisionDigest,
  revisionKey,
  validateContent,
} from "./quality.ts";

export async function canPublish(
  r: Revision,
  records: ReadonlyMap<string, Revision>,
  now: string,
) {
  const reasons: string[] = [];
  if (!Number.isFinite(Date.parse(now)))
    throw new Error("INVALID_VALIDATION_TIME");
  if (r.status !== "PUBLISHED") reasons.push("STATE_NOT_PUBLISHED");
  const digest = await revisionDigest(r);
  const results = await validateContent(r, { records, at: now });
  for (const v of results) {
    // Missing evidence is not a presentational state or a human task. The
    // release builder simply does not admit the record.
    if (
      v.status === "UNKNOWN" ||
      v.status === "FAIL" ||
      (v.status === "WARNING" && v.severity !== "MINOR")
    )
      reasons.push(v.code);
  }
  if (
    referencedRevisions(r).some(
      (ref) => records.get(revisionKey(ref))?.status !== "PUBLISHED",
    )
  )
    reasons.push("UNAVAILABLE_DEPENDENCY");
  return {
    ok: reasons.length === 0,
    digest,
    reasons: [...new Set(reasons)],
    results,
  };
}

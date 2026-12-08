import { canonical } from "./digest.ts";
import type { Review, Revision } from "./model.ts";
import {
  referencedRevisions,
  revisionDigest,
  revisionKey,
  validateContent,
  validatorVersion,
} from "./quality.ts";

export type SignedReview = Review & {
  rulesVersion: string;
  covered: string[];
  signature: string;
};
export type Reviewer = {
  id: string;
  roles: Review["role"][];
  publicKey: JsonWebKey;
  locales: string[];
};
const trustedReviewers: readonly Reviewer[] = []; // Owner-managed public keys only. No default approver.
const at = (x: string) => Number.isFinite(Date.parse(x));
export function reviewSigningBody(review: SignedReview) {
  return {
    id: review.id,
    content: review.content,
    reviewerId: review.reviewerId,
    role: review.role,
    decision: review.decision,
    at: review.at,
    digest: review.digest,
    notes: review.notes,
    rulesVersion: review.rulesVersion,
    covered: review.covered,
  };
}
export async function authenticReview(
  review: SignedReview,
  r: Revision,
  digest: string,
  reviewers: readonly Reviewer[] = trustedReviewers,
) {
  if (
    review.digest !== digest ||
    revisionKey(review.content) !== revisionKey(r) ||
    review.rulesVersion !== validatorVersion ||
    !at(review.at) ||
    !review.notes.trim() ||
    !Array.isArray(review.covered)
  )
    return false;
  const reviewer = reviewers.find(
    (v) =>
      v.id === review.reviewerId &&
      v.roles.includes(review.role) &&
      v.locales.includes(r.locale),
  );
  if (!reviewer || !/^[a-f0-9]{128}$/u.test(review.signature)) return false;
  try {
    const key = await crypto.subtle.importKey(
      "jwk",
      reviewer.publicKey,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"],
    );
    const bytes = Uint8Array.from(review.signature.match(/../gu) ?? [], (v) =>
      parseInt(v, 16),
    );
    return await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      key,
      bytes,
      new TextEncoder().encode(canonical(reviewSigningBody(review))),
    );
  } catch {
    return false;
  }
}
export async function canPublish(
  r: Revision,
  records: ReadonlyMap<string, Revision>,
  reviews: readonly SignedReview[],
  now: string,
  reviewers: readonly Reviewer[] = trustedReviewers,
) {
  const reasons: string[] = [];
  if (r.status !== "APPROVED" && r.status !== "PUBLISHED")
    reasons.push("STATE_NOT_APPROVED");
  const digest = await revisionDigest(r);
  const results = await validateContent(r, { records, at: now });
  const approved: SignedReview[] = [];
  for (const review of reviews) {
    if (at(now) && Date.parse(review.at) > Date.parse(now)) continue;
    if (!(await authenticReview(review, r, digest, reviewers))) continue;
    if (review.decision === "REJECT") reasons.push("REVIEW_REJECTED");
    else if (review.decision === "APPROVE") approved.push(review);
  }
  const required: Review["role"][] =
    r.kind === "audio"
      ? ["linguist", "license", "audio"]
      : ["linguist", "license"];
  for (const role of required)
    if (!approved.some((x) => x.role === role))
      reasons.push("REVIEW_REQUIRED:" + role);
  for (const result of results) {
    if (
      (result.status === "FAIL" || result.status === "WARNING") &&
      result.severity !== "MINOR"
    )
      reasons.push(result.code);
    if (
      result.status === "UNKNOWN" &&
      !approved.some(
        (x) =>
          x.role === (result.validatorId === "audio" ? "audio" : "linguist") &&
          x.covered.includes(result.validatorId + ":" + result.field),
      )
    )
      reasons.push(result.code);
  }
  if (
    referencedRevisions(r).some(
      (ref) =>
        !["APPROVED", "PUBLISHED"].includes(
          records.get(revisionKey(ref))?.status ?? "",
        ),
    )
  )
    reasons.push("UNAPPROVED_DEPENDENCY");
  return {
    ok: reasons.length === 0,
    digest,
    reasons: [...new Set(reasons)],
    results,
  };
}

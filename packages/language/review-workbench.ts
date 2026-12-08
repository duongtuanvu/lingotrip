import { canonical } from "./digest.ts";
import {
  authenticReview,
  reviewSigningBody,
  type Reviewer,
  type SignedReview,
} from "./gate.ts";
import type { Link, Review, Revision } from "./model.ts";
import { packsById } from "./packs.ts";
import {
  revisionDigest,
  revisionKey,
  validateContent,
  validatorVersion,
} from "./quality.ts";
import { validateRevision } from "./schema.ts";

type Role = Review["role"];
const reviewRoles: readonly Role[] = ["linguist", "license", "audio"];
export type DecisionInput = {
  content: Link;
  digest: string;
  rulesVersion: string;
  decision: "APPROVE" | "REJECT" | null;
  notes: string;
  covered: string[];
};
export type Workbook = {
  format: 1;
  reviewerId: string;
  role: Role;
  entries: DecisionInput[];
};
const ownRole = (id: string) => (id === "audio" ? "audio" : "linguist");
const idPattern = /^[a-z0-9][a-z0-9-]{0,63}$/u;
function assertWorkbench(on: boolean, msg: string): asserts on {
  if (!on) throw new Error(msg);
}
function index(records: readonly Revision[]) {
  assertWorkbench(
    Array.isArray(records) && records.length > 0 && records.length <= 300,
    "EXPECTED_1_TO_300_REVISIONS",
  );
  const entries = new Map<string, Revision>();
  for (const r of records) {
    const errors = validateRevision(r, packsById);
    assertWorkbench(
      errors.length === 0,
      "INVALID_REVISION:" + errors.join(","),
    );
    assertWorkbench(
      !entries.has(revisionKey(r)),
      "DUPLICATE_REVISION:" + revisionKey(r),
    );
    entries.set(revisionKey(r), r);
  }
  return entries;
}
export async function prepareWorkbook(
  records: readonly Revision[],
  reviewerId: string,
  role: Role,
  at: string,
) {
  assertWorkbench(
    idPattern.test(reviewerId) && reviewRoles.includes(role),
    "INVALID_REVIEWER_OR_ROLE",
  );
  assertWorkbench(Number.isFinite(Date.parse(at)), "INVALID_REVIEW_TIME");
  const recordsById = index(records);
  const entries: DecisionInput[] = [];
  const findings = [];
  for (const r of recordsById.values()) {
    const issues = await validateContent(r, { records: recordsById, at });
    const evidence = issues
      .filter((x) => x.status === "UNKNOWN" && ownRole(x.validatorId) === role)
      .map((x) => x.validatorId + ":" + x.field);
    entries.push({
      content: { id: r.id, version: r.version },
      digest: await revisionDigest(r),
      rulesVersion: validatorVersion,
      decision: null,
      notes: "",
      covered: [],
    });
    findings.push({
      content: { id: r.id, version: r.version },
      eligibleCoverage: evidence,
      validation: issues.filter((x) => x.status !== "PASS"),
    });
  }
  return {
    workbook: { format: 1, reviewerId, role, entries } satisfies Workbook,
    findings,
  };
}
export async function signWorkbook(
  records: readonly Revision[],
  workbook: Workbook,
  publicReviewer: Reviewer,
  key: CryptoKey,
  at: string,
) {
  const recordsById = index(records);
  assertWorkbench(
    workbook?.format === 1 &&
      workbook.reviewerId === publicReviewer.id &&
      idPattern.test(workbook.reviewerId) &&
      reviewRoles.includes(workbook.role) &&
      publicReviewer.roles.includes(workbook.role),
    "REVIEWER_OR_ROLE_MISMATCH",
  );
  assertWorkbench(Number.isFinite(Date.parse(at)), "INVALID_REVIEW_TIME");
  const canonicalAt = new Date(at).toISOString();
  assertWorkbench(
    Array.isArray(workbook.entries) &&
      workbook.entries.length > 0 &&
      workbook.entries.length <= recordsById.size,
    "INVALID_DECISIONS",
  );
  assertWorkbench(
    key.type === "private" &&
      key.algorithm.name === "ECDSA" &&
      key.usages.includes("sign"),
    "EXPECTED_PRIVATE_SIGNING_KEY",
  );
  assertWorkbench(!publicReviewer.publicKey.d, "PUBLIC_REVIEWER_ONLY");
  const ids = new Set<string>();
  const receipts: SignedReview[] = [];
  for (const entry of workbook.entries) {
    assertWorkbench(
      !!entry?.content &&
        typeof entry.content.id === "string" &&
        Number.isSafeInteger(entry.content.version),
      "INVALID_DECISION_REFERENCE",
    );
    const id = revisionKey(entry.content);
    const r = recordsById.get(id);
    assertWorkbench(
      !!r && publicReviewer.locales.includes(r.locale) && !ids.has(id),
      "REVISION_OR_LOCALE_MISMATCH:" + id,
    );
    ids.add(id);
    assertWorkbench(
      entry.rulesVersion === validatorVersion &&
        entry.digest === (await revisionDigest(r)),
      "STALE_REVIEW:" + id,
    );
    assertWorkbench(
      entry.decision === "APPROVE" || entry.decision === "REJECT",
      "DECISION_REQUIRED:" + id,
    );
    assertWorkbench(
      typeof entry.notes === "string" &&
        entry.notes.trim().length > 0 &&
        entry.notes.length <= 2000,
      "REVIEW_NOTES_REQUIRED:" + id,
    );
    assertWorkbench(
      Array.isArray(entry.covered) &&
        new Set(entry.covered).size === entry.covered.length,
      "INVALID_COVERAGE:" + id,
    );
    const result = await validateContent(r, {
      records: recordsById,
      at: canonicalAt,
    });
    const coverage = new Set(
      result
        .filter(
          (x) =>
            x.status === "UNKNOWN" && ownRole(x.validatorId) === workbook.role,
        )
        .map((x) => x.validatorId + ":" + x.field),
    );
    assertWorkbench(
      entry.covered.every((v) => coverage.has(v)) &&
        (entry.decision !== "REJECT" || !entry.covered.length),
      "UNSUPPORTED_COVERAGE:" + id,
    );
    const receipt: SignedReview = {
      id: crypto.randomUUID(),
      content: { id: r.id, version: r.version },
      reviewerId: workbook.reviewerId,
      role: workbook.role,
      decision: entry.decision,
      at: canonicalAt,
      digest: entry.digest,
      notes: entry.notes.trim(),
      rulesVersion: entry.rulesVersion,
      covered: [...entry.covered].sort(),
      signature: "",
    };
    const bytes = await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      key,
      new TextEncoder().encode(canonical(reviewSigningBody(receipt))),
    );
    receipt.signature = Array.from(new Uint8Array(bytes), (v) =>
      v.toString(16).padStart(2, "0"),
    ).join("");
    assertWorkbench(
      await authenticReview(receipt, r, receipt.digest, [publicReviewer]),
      "SIGNING_KEY_MISMATCH:" + id,
    );
    receipts.push(receipt);
  }
  return receipts;
}

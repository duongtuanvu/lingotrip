import type { ContentStatus } from "./model.ts";
const transitions: Record<ContentStatus, readonly ContentStatus[]> = {
  DRAFT: ["VALIDATING", "REJECTED"],
  VALIDATING: ["VALIDATION_FAILED", "AUTO_VALIDATED", "HUMAN_REVIEW_REQUIRED"],
  VALIDATION_FAILED: ["VALIDATING", "REJECTED"],
  AUTO_VALIDATED: ["HUMAN_REVIEW_REQUIRED"],
  HUMAN_REVIEW_REQUIRED: ["APPROVED", "REJECTED"],
  APPROVED: ["PUBLISHED", "REJECTED", "REVOKED"],
  PUBLISHED: ["DEPRECATED", "REVOKED"],
  REJECTED: [],
  DEPRECATED: ["REVOKED"],
  REVOKED: [],
};
export function canTransition(from: ContentStatus, to: ContentStatus) {
  return transitions[from]?.includes(to) ?? false;
}

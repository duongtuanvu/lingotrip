import {
  experienceStorageKey,
  type ExperienceId,
} from "../../../packages/core/experiences.ts";
import {
  readReviewBook,
  type ReviewBook,
} from "../../../packages/language/practice.ts";

const key = "lingotrip:review:v1";
export type ReviewScope = ExperienceId | "en-GB" | "zh-Hans-CN" | "ko-KR";
function reviewKey(scope: ReviewScope) {
  if (scope === "ko-KR") return key + ":ko-KR";
  return experienceStorageKey(
    key,
    scope === "en-GB" ? "london" : scope === "zh-Hans-CN" ? "beijing" : scope,
  );
}

export function loadReviews(id: ReviewScope = "beijing"): ReviewBook {
  try {
    return readReviewBook(
      JSON.parse(localStorage.getItem(reviewKey(id)) || "null"),
    );
  } catch {
    return {};
  }
}

export function saveReviews(
  entries: ReviewBook,
  id: ReviewScope = "beijing",
): boolean {
  try {
    localStorage.setItem(
      reviewKey(id),
      JSON.stringify({ version: 1, entries }),
    );
    return true;
  } catch {
    return false;
  }
}

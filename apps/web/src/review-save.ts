import {
  experienceStorageKey,
  type ExperienceId,
} from "../../../packages/core/experiences.ts";
import {
  readReviewBook,
  type ReviewBook,
} from "../../../packages/language/practice.ts";

const key = "lingotrip:review:v1";

export function loadReviews(id: ExperienceId = "beijing"): ReviewBook {
  try {
    return readReviewBook(
      JSON.parse(localStorage.getItem(experienceStorageKey(key, id)) || "null"),
    );
  } catch {
    return {};
  }
}

export function saveReviews(
  entries: ReviewBook,
  id: ExperienceId = "beijing",
): boolean {
  try {
    localStorage.setItem(
      experienceStorageKey(key, id),
      JSON.stringify({ version: 1, entries }),
    );
    return true;
  } catch {
    return false;
  }
}

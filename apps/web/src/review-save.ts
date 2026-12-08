import {
  readReviewBook,
  type ReviewBook,
} from "../../../packages/language/practice.ts";

const key = "lingotrip:review:v1";

export function loadReviews(): ReviewBook {
  try {
    return readReviewBook(JSON.parse(localStorage.getItem(key) || "null"));
  } catch {
    return {};
  }
}

export function saveReviews(entries: ReviewBook): boolean {
  try {
    localStorage.setItem(key, JSON.stringify({ version: 1, entries }));
    return true;
  } catch {
    return false;
  }
}

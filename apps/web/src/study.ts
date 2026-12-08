import {
  experienceStorageKey,
  type ExperienceId,
} from "../../../packages/core/experiences.ts";
import type { Entry } from "../../../packages/core/vocabulary.ts";
const safeId = (id: string) => /^[a-z0-9][a-z0-9-]{0,99}$/u.test(id);
const key = "lingotrip:vocab:v1";
export type Study = Record<string, Entry>;
function validEntry(value: unknown, id: string): value is Entry {
  if (!value || typeof value !== "object" || !safeId(id)) return false;
  const e = value as Partial<Entry>;
  return (
    e.id === id &&
    Number.isInteger(e.seen) &&
    Number.isInteger(e.reviews) &&
    Number.isInteger(e.lastSeen) &&
    Number(e.seen) > 0 &&
    Number(e.reviews) >= 0 &&
    Number(e.lastSeen) > 0 &&
    typeof e.saved === "boolean" &&
    typeof e.mastered === "boolean"
  );
}
export function loadStudy(id: ExperienceId = "beijing"): Study {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(experienceStorageKey(key, id)) || "{}",
    );
    return parsed && typeof parsed === "object"
      ? Object.fromEntries(
          Object.entries(parsed).filter(([id, value]) => validEntry(value, id)),
        )
      : {};
  } catch {
    return {};
  }
}
export function persistStudy(study: Study, id: ExperienceId = "beijing") {
  try {
    localStorage.setItem(experienceStorageKey(key, id), JSON.stringify(study));
    return true;
  } catch {
    return false;
  }
}
export function updateStudy(
  study: Study,
  id: string,
  action: "seen" | "save" | "known" | "review",
  now: number,
  available: ReadonlySet<string>,
): Study {
  if (!available.has(id) || !Number.isSafeInteger(now) || now <= 0)
    return study;
  const prior = study[id] ?? {
    id,
    seen: 0,
    saved: false,
    reviews: 0,
    mastered: false,
    lastSeen: now,
  };
  switch (action) {
    case "seen":
      return {
        ...study,
        [id]: { ...prior, seen: prior.seen + 1, lastSeen: now },
      };
    case "save":
      return {
        ...study,
        [id]: { ...prior, seen: Math.max(prior.seen, 1), saved: !prior.saved },
      };
    default:
      return {
        ...study,
        [id]: {
          ...prior,
          seen: Math.max(prior.seen, 1),
          reviews: prior.reviews + 1,
          mastered: action === "known",
        },
      };
  }
}

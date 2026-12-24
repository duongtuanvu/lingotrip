import {
  experiences,
  experienceStorageKey,
  type ExperienceId,
} from "../../../packages/core/experiences.ts";
import type { LessonWord } from "./released-language.ts";

const key = "lingotrip:words:v1";
const limit = 2000;
const texts = [
  "id",
  "zh",
  "pinyin",
  "vi",
  "type",
  "topic",
  "level",
  "example",
  "translation",
] as const;
type Store = Pick<Storage, "getItem" | "setItem">;

function validWord(value: unknown, locale: string): value is LessonWord {
  if (!value || typeof value !== "object") return false;
  const word = value as Partial<LessonWord>;
  return (
    texts.every((field) => typeof word[field] === "string") &&
    /^[a-z0-9][a-z0-9-]{0,99}$/u.test(word.id!) &&
    !!word.zh &&
    !!word.vi &&
    word.locale === locale &&
    Array.isArray(word.audio) &&
    word.audio.every(
      (a) =>
        /^\/audio\/[a-z0-9/_-]+\.(mp3|ogg|wav)$/u.test(a?.path) &&
        !a.path.includes("//") &&
        (a.rate === "normal" || a.rate === "slow"),
    )
  );
}

/** Words the learner has met, as last published. Used only without a network. */
export function loadSavedWords(
  id: ExperienceId,
  storage: () => Store = () => localStorage,
): ReadonlyMap<string, LessonWord> {
  try {
    const saved = JSON.parse(
      storage().getItem(experienceStorageKey(key, id)) || "null",
    ) as { version?: unknown; words?: unknown } | null;
    if (saved?.version !== 1 || !Array.isArray(saved.words)) return new Map();
    return new Map(
      saved.words
        .slice(0, limit)
        .filter((word) => validWord(word, experiences[id].locale))
        .map((word) => [word.id, word]),
    );
  } catch {
    return new Map();
  }
}

/** Failing to keep an offline copy must never interrupt an online lesson. */
export function saveWords(
  id: ExperienceId,
  words: Iterable<LessonWord>,
  storage: () => Store = () => localStorage,
) {
  try {
    storage().setItem(
      experienceStorageKey(key, id),
      JSON.stringify({ version: 1, words: [...words].slice(0, limit) }),
    );
    return true;
  } catch {
    return false;
  }
}

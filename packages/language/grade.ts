import type { Revision } from "./model.ts";

// Retain accents, word order, apostrophes and internal punctuation.
// Match a finite list of reviewed variants; do not grade unseen wording by guesswork.
export function normalizeAnswer(text: string, locale: string) {
  const base = text
    .normalize("NFC")
    .trim()
    .toLocaleLowerCase(locale)
    .replace(/\s+/gu, " ")
    .replace(/[?？！!.。]+$/u, "")
    .trim();
  return locale.startsWith("zh")
    ? base.replace(/^(请问|你好)[，,]\s*/u, "$1")
    : base;
}
export function gradeAnswer(r: Revision<"exercise">, text: string) {
  if (r.status !== "PUBLISHED" || text.length > 240) return null;
  const key = normalizeAnswer(text, r.locale);
  if (!key) return null;
  const matches = r.payload.answers.filter(
    (a) => a.locale === r.locale && normalizeAnswer(a.text, r.locale) === key,
  );
  const classes = new Set(matches.map((a) => a.classification));
  if (classes.size !== 1)
    return {
      classification: "unknown" as const,
      rationaleVi:
        "Cách viết này chưa có trong đáp án đã duyệt; hệ thống không tự kết luận đúng hay sai.",
    };
  return {
    classification: matches[0].classification,
    rationaleVi: matches[0].rationaleVi,
  };
}

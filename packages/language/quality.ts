import { verifyCedictPinyin } from "./source-validation.ts";
import { canonical, sha256 } from "./digest.ts";
import type { Link, Revision, ValidationResult } from "./model.ts";
import { packsById } from "./packs.ts";
import { validateRevision } from "./schema.ts";
import { sourceAllows, sourcesById } from "./sources.ts";

export const validatorVersion = "1.0.0";
export const validatorIds = [
  "schema",
  "vocabulary",
  "spelling",
  "grammar",
  "translation",
  "pronunciation",
  "transliteration",
  "context",
  "culture",
  "proficiency",
  "dialogue",
  "exercise",
  "source",
  "license",
  "duplicate",
  "audio",
  "cross-reference",
] as const;
export type ValidatorId = (typeof validatorIds)[number];
export type Issue = Pick<
  ValidationResult,
  | "code"
  | "field"
  | "description"
  | "status"
  | "severity"
  | "evidence"
  | "suggestedCorrection"
>;
export type Context = { records?: ReadonlyMap<string, Revision>; at: string };
export type Plugin = {
  id: ValidatorId;
  applies: (r: Revision) => boolean;
  run: (r: Revision, ctx: Context) => Issue | null;
};
export const revisionKey = (r: Link) => r.id + "@" + r.version;
// Status is separately versioned operational state, not part of the signed body.
export function revisionDigest(r: Revision) {
  return sha256(canonical({ ...r, status: "DRAFT" }));
}
const issue = (
  status: Issue["status"],
  code: string,
  field: string,
  description: string,
  severity: Issue["severity"] = "MAJOR",
): Issue => ({ status, code, field, description, severity });
const unknown = (id: string, field = "payload") =>
  issue(
    "UNKNOWN",
    id.toUpperCase() + "_EVIDENCE_REQUIRED",
    field,
    "Chưa có phép đối chiếu nguồn cho trường này.",
  );
const fail = (
  code: string,
  field: string,
  description: string,
  severity: Issue["severity"] = "MAJOR",
) => issue("FAIL", code, field, description, severity);
const has =
  (...k: Revision["kind"][]) =>
  (r: Revision) =>
    k.includes(r.kind);
const all = () => true;
function answerIssue(r: Revision) {
  if (r.kind !== "exercise") return null;
  const a = r.payload.answers;
  const valid = a.filter((q) =>
    ["correct", "variant", "alternative"].includes(q.classification),
  );
  if (!valid.length)
    return fail(
      "NO_ACCEPTED_ANSWER",
      "payload.answers",
      "Chưa có đáp án hợp lệ.",
      "CRITICAL",
    );
  const seen = new Map<string, boolean>();
  for (const q of a) {
    const k =
      q.locale +
      "|" +
      q.text
        .normalize("NFC")
        .trim()
        .toLocaleLowerCase(q.locale)
        .replace(/\s+/gu, " ");
    const accepted = valid.includes(q);
    if (seen.has(k) && seen.get(k) !== accepted)
      return fail(
        "CONFLICTING_ANSWER",
        "payload.answers",
        "Một đáp án vừa đúng vừa sai.",
        "CRITICAL",
      );
    seen.set(k, accepted);
  }
  return unknown("exercise", "payload.answers");
}
export function referencedRevisions(r: Revision): Link[] {
  switch (r.kind) {
    case "lesson":
      return [
        ...r.payload.units,
        ...r.payload.interactions.flatMap((i) => i.units),
      ];
    case "vocabulary":
      return [...r.payload.pronunciations, ...r.payload.examples];
    case "example":
      return r.payload.vocabulary;
    case "dialogue":
      return [
        ...r.payload.vocabulary,
        ...r.payload.grammar,
        ...r.payload.culture,
        ...r.payload.turns.flatMap((t) => t.responses),
      ];
    case "grammar":
      return r.payload.examples;
    case "pattern":
      return r.payload.grammar;
    case "pronunciation":
      return r.payload.audio;
    case "audio":
      return [r.payload.content];
    case "exercise":
      return r.payload.prerequisites;
    default:
      return [];
  }
}
function spelling(r: Revision) {
  if (r.kind !== "vocabulary") return unknown("spelling");
  const w = r.payload.lemma;
  if (
    [...w].some(
      (c) => c.codePointAt(0)! < 32 || c === "\u007f" || c === "\ufffd",
    ) ||
    w !== w.normalize("NFC")
  )
    return fail(
      "INVALID_LEMMA",
      "payload.lemma",
      "Ký tự điều khiển, ký tự thay thế hoặc Unicode không chuẩn.",
    );
  const script =
    r.language === "zh"
      ? /\p{Script=Han}/u
      : r.language === "ko"
        ? /\p{Script=Hangul}/u
        : r.language === "en"
          ? /\p{Script=Latin}/u
          : null;
  return script && !script.test(w)
    ? fail(
        "WRONG_SCRIPT",
        "payload.lemma",
        "Không khớp hệ chữ của gói.",
        "CRITICAL",
      )
    : unknown("spelling", "payload.lemma");
}
function englishRule(r: Revision) {
  const text =
    r.kind === "example"
      ? r.payload.text
      : r.kind === "pattern"
        ? r.payload.text
        : null;
  if (!text) return unknown("grammar");
  // Narrow templates with an unambiguous main-clause subject and copula.
  if (
    /^\s*(?:I\s+(?:is|are)|(?:He|She|It)\s+(?:am|are)|(?:We|They|You)\s+(?:am|is))\b/iu.test(
      text,
    )
  )
    return fail(
      "EN_COPULA_AGREEMENT",
      "payload.text",
      "Chủ ngữ không khớp với dạng của be trong mẫu câu đơn.",
    );
  return unknown("grammar");
}
function chineseRule(r: Revision) {
  if (r.kind !== "vocabulary" || r.payload.details?.language !== "zh")
    return unknown("transliteration");
  const d = r.payload.details;
  if (
    !/^[A-Za-züÜ]+(?:[A-Za-züÜāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜńňǹḿ\p{M}\s'’·-])*$/iu.test(
      d.pinyin.normalize("NFC"),
    ) &&
    !/^[\p{Script=Latin}\p{M}\s'’·-]+$/u.test(d.pinyin)
  )
    return fail(
      "ZH_PINYIN_FORMAT",
      "payload.details.pinyin",
      "Phiên âm chứa ký hiệu không thuộc định dạng Pinyin.",
      "CRITICAL",
    );
  if (d.tones?.some((t) => !Number.isInteger(t) || t < 1 || t > 5))
    return fail(
      "ZH_TONE_RANGE",
      "payload.details.tones",
      "Âm tiết chỉ chấp nhận thanh 1–5.",
      "CRITICAL",
    );
  if (d.polyphonic && !d.readingContext)
    return fail(
      "ZH_POLYPHONIC_CONTEXT",
      "payload.details.readingContext",
      "Từ đa âm thiếu ngữ cảnh đọc.",
    );
  const match = verifyCedictPinyin(r);
  if (match === "MATCH")
    return issue(
      "PASS",
      "CEDICT_PINYIN_MATCH",
      "payload.details.pinyin",
      "Phiên âm khớp mục từ trong bản CC-CEDICT đã ghim.",
      "MINOR",
    );
  if (match === "MISMATCH")
    return fail(
      "CEDICT_PINYIN_MISMATCH",
      "payload.details.pinyin",
      "Phiên âm lệch mục từ trong nguồn đã ghim.",
      "CRITICAL",
    );
  return unknown("transliteration", "payload.details.pinyin");
}
function koreanRule(r: Revision) {
  if (r.kind !== "vocabulary" || r.payload.details?.language !== "ko")
    return unknown("transliteration");
  const d = r.payload.details;
  if (!/^[가-힣]+(?:[ -][가-힣]+)*$/u.test(d.hangul))
    return fail(
      "KO_HANGUL_FORMAT",
      "payload.details.hangul",
      "Dạng từ cần Hangul NFC trong fixture chuẩn.",
    );
  if (d.romanization && !/^[a-z\s'-]+$/iu.test(d.romanization))
    return fail(
      "KO_ROMANIZATION_FORMAT",
      "payload.details.romanization",
      "Phiên âm Romanization không đúng định dạng.",
    );
  return unknown("transliteration", "payload.details");
}
export const languageRules = {
  en: englishRule,
  zh: chineseRule,
  ko: koreanRule,
};
const specs: Plugin[] = [
  {
    id: "schema",
    applies: all,
    run: (r) => {
      const e = validateRevision(r, packsById);
      return e.length
        ? fail(
            "SCHEMA_INVALID",
            e.join(","),
            "Cấu trúc revision không hợp lệ.",
            "CRITICAL",
          )
        : null;
    },
  },
  {
    id: "vocabulary",
    applies: has("vocabulary"),
    run: (r) =>
      r.kind === "vocabulary" &&
      new Set(r.payload.senses.map((s) => s.id)).size !==
        r.payload.senses.length
        ? fail("DUPLICATE_SENSE_ID", "payload.senses", "ID nghĩa bị trùng.")
        : unknown("vocabulary"),
  },
  {
    id: "spelling",
    applies: has(
      "vocabulary",
      "example",
      "pattern",
      "dialogue",
      "response",
      "exercise",
    ),
    run: spelling,
  },
  {
    id: "grammar",
    applies: has(
      "grammar",
      "pattern",
      "example",
      "dialogue",
      "response",
      "exercise",
    ),
    run: (r) =>
      r.language === "en" ? languageRules.en(r) : unknown("grammar"),
  },
  {
    id: "translation",
    applies: has("vocabulary", "pattern", "example", "dialogue", "response"),
    run: () => unknown("translation"),
  },
  {
    id: "pronunciation",
    applies: has("pronunciation", "audio", "vocabulary"),
    run: () => unknown("pronunciation"),
  },
  {
    id: "transliteration",
    applies: has("vocabulary", "pronunciation"),
    run: (r) =>
      r.language === "zh"
        ? languageRules.zh(r)
        : r.language === "ko"
          ? languageRules.ko(r)
          : unknown("transliteration"),
  },
  { id: "context", applies: all, run: () => unknown("context", "contextVi") },
  {
    id: "culture",
    applies: has("culture", "dialogue", "lesson"),
    run: () => unknown("culture"),
  },
  {
    id: "proficiency",
    applies: all,
    run: (r) =>
      !r.levelId || !r.objectiveIds.length
        ? fail(
            "MISSING_LEARNING_TARGET",
            "levelId,objectiveIds",
            "Thiếu cấp hoặc mục tiêu học.",
          )
        : unknown("proficiency", "levelId"),
  },
  {
    id: "dialogue",
    applies: has("dialogue"),
    run: (r) =>
      r.kind === "dialogue" &&
      new Set(r.payload.turns.map((t) => t.speaker)).size < 2
        ? fail(
            "DIALOGUE_ONE_SPEAKER",
            "payload.turns",
            "Hội thoại chưa có hai vai.",
          )
        : unknown("dialogue"),
  },
  { id: "exercise", applies: has("exercise"), run: answerIssue },
  {
    id: "source",
    applies: all,
    run: (r) =>
      !r.sourceRefs.length
        ? fail(
            "SOURCE_REQUIRED",
            "sourceRefs",
            "Thiếu nguồn theo trường.",
            "CRITICAL",
          )
        : r.sourceRefs.some((f) => !sourcesById.has(f.sourceId))
          ? fail(
              "SOURCE_NOT_REGISTERED",
              "sourceRefs",
              "Nguồn không có trong registry.",
              "CRITICAL",
            )
          : null,
  },
  {
    id: "license",
    applies: all,
    run: (r) =>
      !r.sourceRefs.length ||
      r.sourceRefs.some(
        (f) =>
          !sourceAllows(
            sourcesById.get(f.sourceId),
            r.language,
            f.sourceVersion,
            f.field,
          ),
      )
        ? fail(
            "RIGHTS_UNVERIFIED",
            "sourceRefs",
            "Chưa đủ quyền cho nguồn/phiên bản/trường.",
            "CRITICAL",
          )
        : null,
  },
  {
    id: "duplicate",
    applies: has("vocabulary"),
    run: (r, c) => {
      if (r.kind !== "vocabulary") return null;
      const sense = (v: Revision<"vocabulary">) =>
        canonical(
          v.payload.senses.map((s) => [s.meaningVi, s.contextVi]).sort(),
        );
      for (const v of c.records?.values() ?? [])
        if (
          v.kind === "vocabulary" &&
          v.id !== r.id &&
          v.locale === r.locale &&
          v.payload.lemma.normalize("NFC") ===
            r.payload.lemma.normalize("NFC") &&
          v.payload.partOfSpeech === r.payload.partOfSpeech &&
          sense(v) === sense(r)
        )
          return fail(
            "DUPLICATE_VOCABULARY",
            "payload.senses",
            "Trùng từ và nghĩa trong cùng locale.",
          );
      return null;
    },
  },
  {
    id: "audio",
    applies: has("audio"),
    run: (r) =>
      r.kind === "audio" &&
      (!/^\/audio\/[a-z0-9/_-]+\.(?:mp3|ogg|wav)$/u.test(r.payload.assetPath) ||
        r.payload.assetPath.includes("//"))
        ? fail(
            "UNTRUSTED_AUDIO_PATH",
            "payload.assetPath",
            "Audio phải thuộc asset cục bộ.",
            "CRITICAL",
          )
        : unknown("audio"),
  },
  {
    id: "cross-reference",
    applies: all,
    run: (r, c) =>
      referencedRevisions(r).some((l) => !c.records?.has(revisionKey(l)))
        ? fail(
            "MISSING_CONTENT_LINK",
            "payload",
            "Tham chiếu revision không tồn tại.",
            "CRITICAL",
          )
        : null,
  },
];
export async function validateContent(
  r: Revision,
  ctx: Context,
  plugins: readonly Plugin[] = specs,
): Promise<ValidationResult[]> {
  const digest = await revisionDigest(r);
  const invalid = validateRevision(r, packsById);
  const results: ValidationResult[] = [];
  for (const p of plugins) {
    if (!p.applies(r)) continue;
    if (invalid.length && p.id !== "schema") continue;
    const found = p.run(r, ctx);
    const result =
      found ?? issue("PASS", "OK", "", "Kiểm tra xác định đạt.", "MINOR");
    results.push({
      ...result,
      validatorId: p.id,
      validatorVersion,
      content: { id: r.id, version: r.version },
      at: ctx.at,
      digest,
      sourceRefs: r.sourceRefs ?? [],
      needsHuman: false,
    });
  }
  return results;
}

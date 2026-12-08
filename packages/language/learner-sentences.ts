import type { LearnerSentence, Revision } from "./model.ts";

type Issue = {
  id: string;
  version: number;
  field: string;
  sentence: number;
  code: string;
};
const compact = (s: string) => s.normalize("NFC").trim().replace(/\s+/gu, " ");
const punctuation = /[?!。！？.]+$/u;
// Matches explicit numerals; lexical number words are annotated when they carry a quantity.
// Kept conservative: this checker is not a Vietnamese or Mandarin parser.
function quantitiesIn(s: string) {
  return (
    s.match(
      /(?:\p{Nd}+(?:[.,:]\p{Nd}+)*)|(?:[〇零一二两兩三四五六七八九十百千万萬幾几]+(?=[瓶张張个個本件份杯盒袋元块塊公里米斤公斤分钟分鐘号號]))/gu,
    ) ?? []
  );
}
function fields(record: Revision): [string, string][] {
  switch (record.kind) {
    case "example":
      return [
        ["payload.text", record.payload.text],
        ["payload.translationVi", record.payload.translationVi],
      ];
    case "dialogue":
      return record.payload.turns.flatMap((turn, i) => [
        [`payload.turns.${i}.text`, turn.text],
        [`payload.turns.${i}.translationVi`, turn.translationVi],
      ]);
    case "response":
      return [
        ["payload.text", record.payload.text],
        ["payload.meaningVi", record.payload.meaningVi],
      ];
    case "exercise":
      return [
        ["payload.prompt", record.payload.prompt],
        ["payload.explanationVi", record.payload.explanationVi],
        ...record.payload.answers.flatMap((a, i): [string, string][] => {
          const rationale: [string, string] = [
            `payload.answers.${i}.rationaleVi`,
            a.rationaleVi,
          ];
          const answer = `payload.answers.${i}.text`;
          // A lexical choice (e.g. a stand-alone word) need not be a sentence.
          // Authors may also explicitly mark an answer as a teaching sentence.
          const sentence =
            punctuation.test(a.text.trim()) ||
            (Array.isArray(record.learnerSentences) &&
              record.learnerSentences.some(
                (annotation) => annotation?.field === answer,
              ));
          return sentence ? [[answer, a.text], rationale] : [rationale];
        }),
      ];
    default:
      return [];
  }
}
function splitSentences(text: string) {
  // Split after common CJK terminators or Western punctuation with a whitespace
  // boundary. This preserves decimals and leaves a final unpunctuated fragment for detection.
  return text
    .trim()
    .split(/(?<=[。！？])\s*|(?<=[.!?])\s+/u)
    .filter(Boolean);
}
function contains(text: string, anchor: unknown) {
  return (
    typeof anchor === "string" &&
    compact(anchor).length > 0 &&
    compact(text).includes(compact(anchor))
  );
}
export function checkLearnerSentences(record: Revision): Issue[] {
  const work = fields(record);
  if (!work.length) return [];
  const issues: Issue[] = [];
  const report = (field: string, sentence: number, code: string) =>
    issues.push({
      id: record.id,
      version: record.version,
      field,
      sentence,
      code,
    });
  const byKey = new Map<string, LearnerSentence>();
  let marked = 0;
  if (
    record.learnerSentences !== undefined &&
    !Array.isArray(record.learnerSentences)
  )
    report("learnerSentences", 0, "BAD_SENTENCE_ANNOTATIONS");
  for (const a of Array.isArray(record.learnerSentences)
    ? record.learnerSentences
    : []) {
    if (
      !a ||
      typeof a.field !== "string" ||
      !Number.isInteger(a.sentence) ||
      a.sentence < 1
    ) {
      report("learnerSentences", 0, "INVALID_SENTENCE_REFERENCE");
      continue;
    }
    const key = a.field + "#" + a.sentence;
    if (byKey.has(key))
      report(a.field, a.sentence, "DUPLICATE_SENTENCE_REFERENCE");
    byKey.set(key, a);
  }
  for (const [field, text] of work) {
    const sentences = splitSentences(text);
    if (!sentences.length) report(field, 1, "EMPTY_LEARNER_TEXT");
    for (const [i, line] of sentences.entries()) {
      const n = i + 1;
      if (!punctuation.test(line)) report(field, n, "MISSING_TERMINATOR");
      if (/\.{3,}|…|\b(?:TODO|TBD)\b|\{\{[^}]+\}\}|_{2,}/iu.test(line))
        report(field, n, "UNFINISHED_LEARNER_TEXT");
      const a = byKey.get(field + "#" + n);
      if (!a) {
        report(field, n, "MISSING_SENTENCE_STRUCTURE");
        continue;
      }
      marked++;
      if (
        !contains(line, a.subject) ||
        !contains(line, a.predicate) ||
        compact(a.subject) === compact(a.predicate)
      )
        report(field, n, "SUBJECT_PREDICATE_NOT_IN_SENTENCE");
      if (a.quantities !== undefined && !Array.isArray(a.quantities))
        report(field, n, "INVALID_QUANTITY_STRUCTURE");
      const groups = new Map<string, number>();
      for (const q of Array.isArray(a.quantities) ? a.quantities : []) {
        if (
          !q ||
          !["count", "measurement", "identifier"].includes(q.kind) ||
          !contains(line, q.token) ||
          !contains(line, q.noun) ||
          !contains(line, q.unit) ||
          compact(q.noun) === compact(q.unit) ||
          compact(q.token) === compact(q.unit)
        ) {
          report(field, n, "QUANTITY_MISSING_NOUN_OR_UNIT");
          continue;
        }
        const k = compact(q.token);
        groups.set(k, (groups.get(k) ?? 0) + 1);
      }
      for (const nToken of quantitiesIn(line)) {
        const amount = groups.get(nToken) ?? 0;
        if (amount === 0) report(field, n, "QUANTITY_UNANNOTATED");
        else groups.set(nToken, amount - 1);
      }
    }
  }
  if (marked < byKey.size)
    report("learnerSentences", 0, "ANNOTATION_TARGET_NOT_FOUND");
  return issues;
}
export function assertLearnerSentences(records: Iterable<Revision>) {
  const errors = [...records].flatMap(checkLearnerSentences);
  if (errors.length)
    throw new Error(
      "LEARNER_SENTENCES_FAILED: " + JSON.stringify(errors.slice(0, 20)),
    );
}

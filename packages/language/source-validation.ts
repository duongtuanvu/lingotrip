import snapshot from "../../content/language/sources/cedict-pilot-readings.json" with { type: "json" };
import type { Revision } from "./model.ts";
import { sourceAllows, sourcesById } from "./sources.ts";

const field = "payload.details.pinyin";
const key = (s: string) =>
  s
    .toLowerCase()
    .replace(/u:|v/gu, "ü")
    .normalize("NFD")
    .replace(/[\s'’·-]+/gu, "");
function numbered(s: string) {
  return key(
    s.replace(/([a-züv:]+)([1-5])/gu, (_, base: string, tone: string) => {
      const p = base.replace(/u:|v/gu, "ü");
      if (tone === "5") return p;
      let i = p.indexOf("a");
      if (i < 0) i = p.indexOf("e");
      if (i < 0) i = p.indexOf("ou");
      if (i < 0) i = p.search(/[iouü](?!.*[iouü])/u);
      return i < 0
        ? base
        : p.slice(0, i + 1) +
            ["̄", "́", "̌", "̀"][Number(tone) - 1] +
            p.slice(i + 1);
    }),
  );
}
export function verifyCedictPinyin(
  r: Revision,
): "MATCH" | "MISMATCH" | "NO_EVIDENCE" {
  if (r.kind !== "vocabulary" || r.locale !== "zh-Hans-CN")
    return "NO_EVIDENCE";
  const d = r.payload.details;
  if (d?.language !== "zh" || d.simplified !== r.payload.lemma)
    return "NO_EVIDENCE";
  const source = r.sourceRefs.find(
    (f) =>
      f.sourceId === snapshot.sourceId &&
      f.sourceVersion === snapshot.version &&
      f.field === field &&
      f.locator === "Headword " + d.simplified,
  );
  if (
    !source ||
    !sourceAllows(
      sourcesById.get(source.sourceId),
      r.language,
      source.sourceVersion,
      field,
    )
  )
    return "NO_EVIDENCE";
  const readings = snapshot.rows.filter((x) => x.hanzi === d.simplified);
  if (!readings.length) return "NO_EVIDENCE";
  return readings.some((row) => numbered(row.numbered) === key(d.pinyin))
    ? "MATCH"
    : "MISMATCH";
}

/** Composition is attributed separately: it is never a full dictionary entry. */
export function verifyCedictComponents(
  r: Revision,
): "MATCH" | "MISMATCH" | "NO_EVIDENCE" {
  if (r.kind !== "vocabulary" || r.locale !== "zh-Hans-CN")
    return "NO_EVIDENCE";
  const d = r.payload.details;
  if (d?.language !== "zh" || d.simplified !== r.payload.lemma)
    return "NO_EVIDENCE";
  const phrase = snapshot.compoundComponents.find(
    (p) => p.hanzi === d.simplified,
  );
  if (
    !phrase ||
    phrase.components.map((p) => p.hanzi).join("") !== d.simplified
  )
    return "NO_EVIDENCE";
  const locator =
    "Components " + phrase.components.map((p) => p.hanzi).join("+");
  const ref = r.sourceRefs.find(
    (p) =>
      p.sourceId === snapshot.sourceId &&
      p.sourceVersion === snapshot.version &&
      p.field === field &&
      p.locator === locator,
  );
  if (
    !ref ||
    !sourceAllows(
      sourcesById.get(ref.sourceId),
      r.language,
      ref.sourceVersion,
      field,
    )
  )
    return "NO_EVIDENCE";
  if (
    phrase.components.some(
      (p) =>
        !snapshot.rows.some(
          (x) => x.hanzi === p.hanzi && x.numbered === p.numbered,
        ),
    )
  )
    return "NO_EVIDENCE";
  return phrase.components.map((p) => numbered(p.numbered)).join("") ===
    key(d.pinyin)
    ? "MATCH"
    : "MISMATCH";
}

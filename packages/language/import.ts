import { canonical, sha256 } from "./digest.ts";
import { packsById } from "./packs.ts";
import type { Revision } from "./model.ts";
import { validateRevision } from "./schema.ts";
import { sourcesById, type Source } from "./sources.ts";

const fields = new Set([
  "id",
  "version",
  "kind",
  "language",
  "locale",
  "curriculumId",
  "curriculumVersion",
  "levelId",
  "topicIds",
  "objectiveIds",
  "register",
  "contextVi",
  "sourceRefs",
  "payload",
  "learnerSentences",
]);
const jsonFields = new Set([
  "version",
  "topicIds",
  "objectiveIds",
  "sourceRefs",
  "payload",
  "learnerSentences",
]);
const maxBytes = 2_000_000;
function decodeRow(row: Record<string, string>) {
  for (const k of Object.keys(row))
    if (!fields.has(k)) throw new Error("UNKNOWN_COLUMN:" + k);
  return Object.fromEntries(
    Object.entries(row).map(([k, v]) => [
      k,
      k === "levelId" && !v ? null : jsonFields.has(k) ? JSON.parse(v) : v,
    ]),
  );
}
function csv(raw: string): unknown[] {
  const rows: string[][] = [];
  let row: string[] = [],
    cell = "",
    quoted = false,
    ending = false;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (quoted) {
      if (c === '"') {
        if (raw[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = false;
          ending = true;
        }
      } else cell += c;
      continue;
    }
    if (c === '"' && !cell && !ending) {
      quoted = true;
      continue;
    }
    if (c === "," || c === "\n" || c === "\r") {
      row.push(cell);
      cell = "";
      ending = false;
      if (c !== ",") {
        if (c === "\r" && raw[i + 1] === "\n") i++;
        rows.push(row);
        row = [];
      }
      continue;
    }
    if (ending || c === '"') throw new Error("INVALID_CSV_QUOTE");
    cell += c;
  }
  if (quoted) throw new Error("UNTERMINATED_CSV");
  if (cell || row.length || ending) {
    row.push(cell);
    rows.push(row);
  }
  const hdr = rows.shift();
  if (
    !hdr ||
    hdr.length !== new Set(hdr).size ||
    hdr.some((k) => !fields.has(k))
  )
    throw new Error("INVALID_CSV_HEADER");
  return rows
    .filter((r) => r.some(Boolean))
    .map((r) => {
      if (r.length !== hdr.length) throw new Error("INVALID_CSV_WIDTH");
      return decodeRow(Object.fromEntries(hdr.map((k, i) => [k, r[i]])));
    });
}
function xml(raw: string): unknown[] {
  // Deliberately narrow interchange format, no DTD, DOCTYPE, namespace, CDATA or entity declarations.
  const root = raw
    .trim()
    .match(/^<language-import>([\s\S]*)<\/language-import>$/u);
  if (!root || /[<]\s*[!?]/u.test(raw)) throw new Error("UNSAFE_XML_OR_ROOT");
  const rows = [];
  let body = root[1].trim();
  while (body) {
    const row = body.match(/^<record>([\s\S]*?)<\/record>/u);
    if (!row) throw new Error("INVALID_XML_ROW");
    const values: Record<string, string> = Object.create(null);
    let content = row[1].trim();
    while (content) {
      const m = content.match(/^<field name="([A-Za-z]+)">([^<]*)<\/field>/u);
      if (
        !m ||
        !fields.has(m[1]) ||
        m[1] in values ||
        /&(?!amp;|lt;|gt;|quot;|apos;)/u.test(m[2])
      )
        throw new Error("INVALID_XML_FIELD");
      const entities: Record<string, string> = {
        amp: "&",
        lt: "<",
        gt: ">",
        quot: '"',
        apos: "'",
      };
      values[m[1]] = m[2].replace(
        /&(amp|lt|gt|quot|apos);/gu,
        (_, n) => entities[n],
      );
      content = content.slice(m[0].length).trim();
    }
    rows.push(decodeRow(values));
    body = body.slice(row[0].length).trim();
  }
  return rows;
}
const normal = (x: unknown): unknown =>
  typeof x === "string"
    ? x.trim().normalize("NFC")
    : Array.isArray(x)
      ? x.map(normal)
      : x !== null && typeof x === "object"
        ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, normal(v)]))
        : x;

export type Checkpoint = {
  sourceId: string;
  sourceVersion: string;
  checksum: string;
};
export async function importDrafts(
  input: {
    format: "json" | "csv" | "xml";
    bytes: Uint8Array<ArrayBuffer>;
    sourceId: string;
    sourceVersion: string;
    expectedChecksum?: string;
  },
  existing: readonly Revision[] = [],
  registry: ReadonlyMap<string, Source> = sourcesById,
) {
  if (input.bytes.byteLength > maxBytes) throw new Error("DATASET_TOO_LARGE");
  const source = registry.get(input.sourceId);
  if (
    !source ||
    source.version !== input.sourceVersion ||
    source.commercial !== "verified" ||
    source.redistribute !== "verified" ||
    source.modify !== "verified" ||
    source.access === "manual"
  )
    throw new Error("SOURCE_RIGHTS_NOT_VERIFIED");
  const checksum = await sha256(input.bytes);
  if (input.expectedChecksum && input.expectedChecksum !== checksum)
    throw new Error("CHECKSUM_MISMATCH");
  const raw = new TextDecoder("utf-8", { fatal: true }).decode(input.bytes);
  const parsed: unknown =
    input.format === "csv"
      ? csv(raw)
      : input.format === "xml"
        ? xml(raw)
        : JSON.parse(raw);
  if (!Array.isArray(parsed) || parsed.length > 10_000)
    throw new Error("INVALID_DATASET_ROWS");
  const byId = new Map(existing.map((r) => [r.id + "@" + r.version, r]));
  const byLatest = new Map<string, number>();
  for (const r of existing)
    byLatest.set(r.id, Math.max(byLatest.get(r.id) ?? 0, r.version));
  const keyOf = (r: Revision) =>
    r.kind === "vocabulary"
      ? [
          r.language,
          r.locale,
          r.payload.lemma,
          r.payload.partOfSpeech,
          r.payload.senses.map((s) => [s.meaningVi, s.contextVi]),
        ]
      : [r.language, r.locale, r.kind, r.id];
  const seen = new Map(existing.map((r) => [canonical(keyOf(r)), r.id]));
  const created: Revision[] = [];
  const errors: { row: number; codes: string[] }[] = [];
  let skipped = 0;
  for (const [index, row] of parsed.entries()) {
    if (!row || typeof row !== "object" || Array.isArray(row)) {
      errors.push({ row: index + 1, codes: ["ROW_NOT_OBJECT"] });
      continue;
    }
    const candidate = {
      ...(normal(row) as Record<string, unknown>),
      status: "DRAFT",
      provenance: "import",
    };
    const codes = validateRevision(candidate, packsById);
    if (codes.length) {
      errors.push({ row: index + 1, codes });
      continue;
    }
    const r = candidate as unknown as Revision;
    const rights = r.sourceRefs.filter(
      (s) => s.sourceId === source.id && s.sourceVersion === source.version,
    );
    if (
      !source.languages.includes(r.language) ||
      !rights.length ||
      rights.some((s) => !source.allowedFields.includes(s.field)) ||
      (r.kind === "audio" && source.audio !== "verified")
    ) {
      errors.push({ row: index + 1, codes: ["SOURCE_SCOPE_MISMATCH"] });
      continue;
    }
    const id = r.id + "@" + r.version,
      prior = byId.get(id),
      key = canonical(keyOf(r));
    if (prior) {
      if (canonical({ ...prior, status: "DRAFT" }) === canonical(r)) skipped++;
      else errors.push({ row: index + 1, codes: ["REVISION_IMMUTABLE"] });
      continue;
    }
    if (r.version !== (byLatest.get(r.id) ?? 0) + 1) {
      errors.push({ row: index + 1, codes: ["VERSION_GAP"] });
      continue;
    }
    if (seen.has(key) && seen.get(key) !== r.id) {
      errors.push({ row: index + 1, codes: ["DUPLICATE_SENSE"] });
      continue;
    }
    byId.set(id, r);
    byLatest.set(r.id, r.version);
    seen.set(key, r.id);
    created.push(r);
  }
  return {
    checkpoint: {
      sourceId: source.id,
      sourceVersion: source.version,
      checksum,
    } satisfies Checkpoint,
    created: errors.length ? [] : created,
    errors,
    skipped,
    applied: errors.length === 0,
  };
}

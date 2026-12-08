import test from "node:test";
import assert from "node:assert/strict";
import { importDrafts } from "../packages/language/import.ts";
import { draftLegacyWord } from "../packages/language/legacy.ts";
import { vocabulary } from "../packages/core/vocabulary.ts";

const version = "2026-12-07T06:04:36Z";
const ref = {
  sourceId: "cc-cedict",
  sourceVersion: version,
  field: "payload.details.pinyin",
  locator: "headword 行李",
};
const record = { ...draftLegacyWord(vocabulary[0]), sourceRefs: [ref] };
function json(x: unknown) {
  return new TextEncoder().encode(JSON.stringify(x));
}
const opt = {
  format: "json" as const,
  sourceId: "cc-cedict",
  sourceVersion: version,
};
test("normalizes, deduplicates, records checksum and strips approval input", async () => {
  const first = await importDrafts({
    ...opt,
    bytes: json([{ ...record, status: "PUBLISHED" }]),
  });
  assert.equal(first.applied, true);
  assert.equal(first.created[0].status, "DRAFT");
  assert.match(first.checkpoint.checksum, /^[a-f0-9]{64}$/u);
  const repeat = await importDrafts(
    {
      ...opt,
      bytes: json([{ ...record, status: "PUBLISHED" }]),
      expectedChecksum: first.checkpoint.checksum,
    },
    first.created,
  );
  assert.equal(repeat.skipped, 1);
  assert.equal(repeat.created.length, 0);
  assert.deepEqual(first.checkpoint, repeat.checkpoint);
  await assert.rejects(
    importDrafts({ ...opt, bytes: json([record]), expectedChecksum: "bad" }),
    /CHECKSUM_MISMATCH/u,
  );
});
test("never overwrites existing revisions and rolls back mixed input", async () => {
  const first = await importDrafts({ ...opt, bytes: json([record]) });
  const change = {
    ...record,
    payload: { ...record.payload, partOfSpeech: "Mục kiểm thử" },
  };
  const batch = await importDrafts(
    { ...opt, bytes: json([{ ...change, version: 2 }, change]) },
    first.created,
  );
  assert.equal(batch.applied, false);
  assert.deepEqual(batch.created, []);
  assert.equal(batch.errors[0].codes[0], "REVISION_IMMUTABLE");
  const valid = await importDrafts(
    { ...opt, bytes: json([{ ...change, version: 2 }]) },
    first.created,
  );
  assert.equal(valid.created[0].version, 2);
  assert.ok(first.created[0].kind === "vocabulary");
  assert.equal(
    first.created[0].payload.partOfSpeech,
    record.payload.partOfSpeech,
  );
});
test("handles strict CSV and XML, rejects XXE, rights mismatch and duplicate senseless IDs", async () => {
  const fields = Object.entries(record).filter(
    ([k]) => k !== "status" && k !== "provenance",
  );
  const val = (v: unknown) =>
    v === null ? "" : typeof v === "string" ? v : JSON.stringify(v);
  const encode = (s: string) =>
    s.replace(/&/gu, "&amp;").replace(/</gu, "&lt;");
  const csv =
    fields.map(([k]) => k).join(",") +
    "\r\n" +
    fields.map(([, v]) => '"' + val(v).replace(/"/gu, '""') + '"').join(",");
  const xml =
    "<language-import><record>" +
    fields
      .map(([k, v]) => '<field name="' + k + '">' + encode(val(v)) + "</field>")
      .join("") +
    "</record></language-import>";
  for (const [format, raw] of [
    ["csv", csv],
    ["xml", xml],
  ] as const) {
    const r = await importDrafts({
      ...opt,
      format,
      bytes: new TextEncoder().encode(raw),
    });
    assert.deepEqual(r.errors, []);
    assert.equal(r.created[0].id, record.id);
  }
  await assert.rejects(
    importDrafts({
      ...opt,
      format: "xml",
      bytes: new TextEncoder().encode(
        '<!DOCTYPE r [<!ENTITY x SYSTEM "file:///etc/passwd">]><language-import/>',
      ),
    }),
    /UNSAFE_XML/u,
  );
  await assert.rejects(
    importDrafts({
      ...opt,
      sourceId: "krdict",
      sourceVersion: "unverified",
      bytes: json([record]),
    }),
    /SOURCE_RIGHTS_NOT_VERIFIED/u,
  );
  const dup = await importDrafts({
    ...opt,
    bytes: json([record, { ...record, id: "alternate-id" }]),
  });
  assert.equal(dup.errors[0].codes[0], "DUPLICATE_SENSE");
});

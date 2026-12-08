import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import assert from "node:assert/strict";
import console from "node:console";
import process from "node:process";
import source from "../content/language/sources/cedict-pilot-readings.json" with { type: "json" };

const input = process.argv[2];
if (!input) throw new Error("Pass the official CC-CEDICT .gz file");
const bytes = readFileSync(input);
assert.equal(
  createHash("sha256").update(bytes).digest("hex"),
  source.archiveSha256,
  "Snapshot changed; do not refresh without a new pinned version.",
);
const raw = gunzipSync(bytes, { maxOutputLength: 64_000_000 }).toString("utf8");
assert.equal(raw.match(/^#! date=(.+)$/mu)?.[1]?.trim(), source.version);
const entries = new Set();
for (const line of raw.split("\n")) {
  const m = line.match(/^\S+ (\S+) \[([a-züv:0-5 '-]+)\] \//iu);
  if (m) entries.add(m[1] + "\0" + m[2]);
}
for (const r of source.rows)
  assert.ok(
    entries.has(r.hanzi + "\0" + r.numbered),
    "Source row differs: " + r.hanzi,
  );
console.log(
  JSON.stringify({
    source: source.sourceId,
    version: source.version,
    exactRows: source.rows.length,
    result: "PASS",
  }),
);

import { readFile, writeFile, rename } from "node:fs/promises";
import { importDrafts } from "../packages/language/import.ts";
import type { Revision } from "../packages/language/model.ts";

const [format, path, sourceId, sourceVersion, out, expectedChecksum] =
  process.argv.slice(2);
if (
  (format !== "json" && format !== "csv" && format !== "xml") ||
  !path ||
  !sourceId ||
  !sourceVersion ||
  !out
)
  throw new Error(
    "Usage: node scripts/language-import.ts <json|csv|xml> <dataset> <source-id> <version> <draft-store.json> [sha256]",
  );
let prior: Revision[];
try {
  const value: unknown = JSON.parse(await readFile(out, "utf8"));
  if (!Array.isArray(value)) throw new Error("Invalid draft store");
  prior = value as Revision[];
} catch (e) {
  if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  prior = [];
}
const result = await importDrafts(
  {
    format,
    bytes: Uint8Array.from(await readFile(path)),
    sourceId,
    sourceVersion,
    expectedChecksum,
  },
  prior,
);
console.log(
  JSON.stringify(
    {
      checkpoint: result.checkpoint,
      created: result.created.length,
      skipped: result.skipped,
      errors: result.errors,
    },
    null,
    2,
  ),
);
if (!result.applied) process.exitCode = 1;
else if (result.created.length) {
  const temp = out + "." + crypto.randomUUID() + ".tmp";
  await writeFile(
    temp,
    JSON.stringify([...prior, ...result.created], null, 2) + "\n",
    { flag: "wx" },
  );
  await rename(temp, out);
}

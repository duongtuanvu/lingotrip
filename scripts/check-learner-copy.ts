import { readFile } from "node:fs/promises";
import type { Revision } from "../packages/language/model.ts";
import { checkLearnerSentences } from "../packages/language/learner-sentences.ts";
import { validateRevision } from "../packages/language/schema.ts";
import { packsById } from "../packages/language/packs.ts";

const [path, ...flags] = process.argv.slice(2);
if (!path || flags.some((f) => f !== "--strict")) {
  throw new Error(
    "Usage: node scripts/check-learner-copy.ts <language-revisions.json> [--strict]",
  );
}
const data: unknown = JSON.parse(await readFile(path, "utf8"));
if (!Array.isArray(data)) throw new Error("EXPECTED_REVISION_ARRAY");
const schemaIssues = data.flatMap((r, index) =>
  validateRevision(r, packsById).map((field) => ({ row: index + 1, field })),
);
if (schemaIssues.length)
  throw new Error(
    "INVALID_REVISIONS: " + JSON.stringify(schemaIssues.slice(0, 20)),
  );
const issues = (data as Revision[]).flatMap(checkLearnerSentences);
const byCode: Record<string, number> = {};
for (const i of issues) byCode[i.code] = (byCode[i.code] ?? 0) + 1;
console.log(
  JSON.stringify(
    { revisions: data.length, issueCount: issues.length, byCode, issues },
    null,
    2,
  ),
);
if (flags.includes("--strict") && issues.length) process.exitCode = 1;

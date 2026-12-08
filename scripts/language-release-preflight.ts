import { lstat, readFile, writeFile } from "node:fs/promises";
import { prepareLanguageRelease } from "../packages/language/release-preflight.ts";
import type { Revision } from "../packages/language/model.ts";
import type { SignedReview } from "../packages/language/gate.ts";
async function read<T>(p: string) {
  const s = await lstat(p);
  if (!s.isFile() || s.size > 2_000_000)
    throw new Error("EXPECTED_BOUNDED_REGULAR_FILE");
  return JSON.parse(await readFile(p, "utf8")) as T;
}
const [draftPath, reviewPath, version, out] = process.argv.slice(2);
if (!draftPath || !reviewPath || !version || !out)
  throw new Error(
    "Usage: language-release-preflight.ts <drafts.json> <signed-receipts.json> <version> <output.json>",
  );
const result = await prepareLanguageRelease(
  {
    version,
    drafts: await read<Revision[]>(draftPath),
    reviews: await read<SignedReview[]>(reviewPath),
  },
  new Date().toISOString(),
);
await writeFile(out, JSON.stringify(result, null, 2) + "\n", {
  flag: "wx",
  mode: 0o600,
});
console.log(
  JSON.stringify(
    result.status === "BLOCKED"
      ? { status: result.status, blocked: result.blockers.length }
      : {
          status: result.status,
          records: result.records,
          manifestDigest: result.manifestDigest,
        },
  ),
);
if (result.status === "BLOCKED") process.exitCode = 1;

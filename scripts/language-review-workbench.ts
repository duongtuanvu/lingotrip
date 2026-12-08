import { readFile, writeFile, lstat } from "node:fs/promises";
import type { Reviewer } from "../packages/language/gate.ts";
import type { Revision } from "../packages/language/model.ts";
import {
  prepareWorkbook,
  signWorkbook,
  type Workbook,
} from "../packages/language/review-workbench.ts";

async function readBounded(path: string, max = 2_000_000) {
  const s = await lstat(path);
  if (!s.isFile() || s.size > max)
    throw new Error("EXPECTED_BOUNDED_REGULAR_FILE");
  return JSON.parse(await readFile(path, "utf8")) as unknown;
}
const [command, input, ...args] = process.argv.slice(2);
if (!input)
  throw new Error(
    "Usage: language-review-workbench.ts prepare|sign <revisions.json> ...",
  );
const revisions = (await readBounded(input)) as Revision[];
const now = new Date().toISOString();
if (command === "prepare") {
  const [reviewerId, role, out] = args;
  if (
    !reviewerId ||
    !out ||
    (role !== "linguist" && role !== "license" && role !== "audio")
  )
    throw new Error(
      "prepare <revisions.json> <reviewer-id> <linguist|license|audio> <workbook.json>",
    );
  const packet = await prepareWorkbook(revisions, reviewerId, role, now);
  await writeFile(out, JSON.stringify(packet.workbook, null, 2) + "\n", {
    flag: "wx",
    mode: 0o600,
  });
  console.log(
    JSON.stringify({ status: "UNSIGNED", findings: packet.findings }, null, 2),
  );
} else if (command === "sign") {
  const [workbookPath, publicPath, keyPath, out] = args;
  if (!workbookPath || !publicPath || !keyPath || !out)
    throw new Error(
      "sign <revisions.json> <workbook.json> <public-reviewer.json> <local-private-jwk.json> <receipts.json>",
    );
  const keyFile = await lstat(keyPath);
  if (process.platform !== "win32" && (keyFile.mode & 0o077) !== 0)
    throw new Error("PRIVATE_KEY_MUST_HAVE_OWNER_ONLY_PERMISSIONS");
  const privateJwk = (await readBounded(keyPath, 16_384)) as JsonWebKey;
  const key = await crypto.subtle.importKey(
    "jwk",
    privateJwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  const signed = await signWorkbook(
    revisions,
    (await readBounded(workbookPath)) as Workbook,
    (await readBounded(publicPath, 16_384)) as Reviewer,
    key,
    now,
  );
  await writeFile(out, JSON.stringify(signed, null, 2) + "\n", {
    flag: "wx",
    mode: 0o600,
  });
  console.log(
    JSON.stringify({
      status: "SIGNED_OFFLINE",
      receipts: signed.length,
      published: 0,
    }),
  );
} else throw new Error("UNKNOWN_REVIEW_COMMAND");

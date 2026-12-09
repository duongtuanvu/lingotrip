import { readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import process from "node:process";
import { gzipSync } from "node:zlib";

const root = resolve(process.argv[2] ?? "dist");
const manifest = JSON.parse(
  await readFile(resolve(root, ".vite/manifest.json"), "utf8"),
);
const entries = Object.keys(manifest).filter((key) => manifest[key].isEntry);
if (!entries.length) throw new Error("Missing Vite entry.");
const scenes = Object.keys(manifest).filter(
  (key) => manifest[key].isDynamicEntry && /(^|\/)scene\.ts$/.test(key),
);
if (scenes.length !== 1)
  throw new Error("Expected exactly one deferred gameplay scene.");

function staticFiles(keys) {
  const visited = new Set();
  const files = new Set();
  function visit(key) {
    if (visited.has(key)) return;
    visited.add(key);
    const chunk = manifest[key];
    if (!chunk) throw new Error("Missing chunk in manifest: " + key);
    for (const path of [chunk.file, ...(chunk.css ?? [])]) {
      if (/\.(?:js|mjs|css)$/.test(path)) files.add(path);
    }
    for (const dependency of chunk.imports ?? []) visit(dependency);
  }
  for (const key of keys) visit(key);
  return files;
}

const shellFiles = staticFiles(entries);
const sceneFiles = staticFiles(scenes);
if ([...sceneFiles].every((path) => shellFiles.has(path)))
  throw new Error("No deferred gameplay bytes beyond app shell.");

async function measure(files) {
  const rows = await Promise.all(
    [...files].sort().map(async (path) => {
      const full = resolve(root, path);
      if (!full.startsWith(root + sep))
        throw new Error("Invalid output path in local manifest.");
      const bytes = await readFile(full);
      return {
        path,
        bytes: bytes.length,
        gzipBytes: gzipSync(bytes, { level: 9 }).length,
      };
    }),
  );
  return {
    bytes: rows.reduce((sum, row) => sum + row.bytes, 0),
    gzipBytes: rows.reduce((sum, row) => sum + row.gzipBytes, 0),
    files: rows,
  };
}

const report = {
  shell: await measure(new Set(["index.html", ...shellFiles])),
  deferredScene: await measure(
    new Set([...sceneFiles].filter((path) => !shellFiles.has(path))),
  ),
};
const referenceFile = process.argv[3];
if (referenceFile) {
  const reference = JSON.parse(await readFile(referenceFile, "utf8"));
  report.comparison = Object.fromEntries(
    ["shell", "deferredScene"].map((stage) => {
      const oldBytes = reference[stage]?.gzipBytes;
      if (!Number.isSafeInteger(oldBytes) || oldBytes < 1)
        throw new Error("Invalid reference gzip byte count: " + stage);
      const delta = report[stage].gzipBytes - oldBytes;
      return [
        stage,
        {
          referenceGzipBytes: oldBytes,
          deltaGzipBytes: delta,
          review: delta >= 10240 || delta / oldBytes >= 0.1,
        },
      ];
    }),
  );
}
process.stdout.write(JSON.stringify(report, null, 2) + "\n");

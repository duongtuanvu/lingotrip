import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";

const script = "scripts/measure-startup-assets.mjs";
const graph = {
  "index.html": {
    isEntry: true,
    file: "index.js",
    imports: ["shared"],
    css: ["ui.css"],
    dynamicImports: ["src/scene.ts", "other"],
  },
  shared: { file: "shared.js", css: ["ui.css"], imports: ["shared"] },
  "src/scene.ts": {
    isDynamicEntry: true,
    file: "scene.js",
    imports: ["shared"],
    css: ["scene.css"],
    dynamicImports: ["other"],
  },
  other: { isDynamicEntry: true, file: "never.js" },
};

function fixture(t: TestContext) {
  const folder = mkdtempSync(join(tmpdir(), "lingotrip-startup-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  mkdirSync(join(folder, ".vite"));
  for (const name of [
    "index.html",
    "index.js",
    "shared.js",
    "scene.js",
    "never.js",
    "ui.css",
    "scene.css",
  ]) {
    writeFileSync(join(folder, name), name);
  }
  writeFileSync(join(folder, ".vite/manifest.json"), JSON.stringify(graph));
  return folder;
}

function report(folder: string, prior?: string) {
  return JSON.parse(
    execFileSync(
      process.execPath,
      [script, folder, ...(prior ? [prior] : [])],
      {
        encoding: "utf8",
      },
    ),
  );
}

test("startup sizes deduplicate shared chunks and exclude unrelated lazy graphs", (t) => {
  const first = report(fixture(t));
  assert.deepEqual(
    first.shell.files.map((row: { path: string }) => row.path),
    ["index.html", "index.js", "shared.js", "ui.css"],
  );
  assert.deepEqual(
    first.deferredScene.files.map((row: { path: string }) => row.path),
    ["scene.css", "scene.js"],
  );
  assert.equal(first.shell.bytes, 33);
});

test("startup snapshot comparison flags large growth per stage without failing build", (t) => {
  const folder = fixture(t);
  const prior = join(folder, "baseline.json");
  const baseline = report(folder);
  writeFileSync(prior, JSON.stringify(baseline));
  writeFileSync(join(folder, "scene.js"), "test".repeat(1200));
  const changed = report(folder, prior);
  assert.equal(changed.comparison.shell.review, false);
  assert.equal(changed.comparison.deferredScene.review, true);
});

test("startup measurement rejects a manifest with no deferred scene", (t) => {
  const folder = fixture(t);
  writeFileSync(
    join(folder, ".vite/manifest.json"),
    JSON.stringify({ entry: graph["index.html"] }),
  );
  const invalid = spawnSync(process.execPath, [script, folder], {
    encoding: "utf8",
  });
  assert.notEqual(invalid.status, 0);
  assert.match(invalid.stderr, /Expected exactly one deferred gameplay scene/);
});

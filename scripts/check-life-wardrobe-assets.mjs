import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { lstat, readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL, URL } from "node:url";
import process from "node:process";

const pins = JSON.parse(
  await readFile(new URL("./life-wardrobe-pins.json", import.meta.url), "utf8"),
);

export async function verifyWardrobe(publicRoot, kind, distRoot) {
  assert.ok(Object.hasOwn(pins, kind), "Expected portrait or walk");
  const pack = pins[kind];
  const expected = Object.keys(pack.files).sort();
  const expectedCount = kind === "walkHd" ? 2 : 8;
  assert.equal(expected.length, expectedCount);
  assert.equal(
    new Set(Object.values(pack.files).map(([, digest]) => digest)).size,
    expectedCount,
    "Duplicate pinned artwork",
  );
  const urls = expected.map((name) => `/art/${pack.directory}/${name}`);
  const checkFile = async (base, url, name) => {
    const path = resolve(base, "." + url);
    assert.ok((await lstat(path)).isFile(), "Expected regular asset: " + url);
    const data = await readFile(path);
    const [length, sha] = pack.files[name];
    assert.equal(data.length, length, "Asset byte length: " + url);
    assert.equal(data.toString("ascii", 0, 4), "RIFF");
    assert.equal(data.readUInt32LE(4) + 8, data.length);
    assert.equal(data.toString("ascii", 8, 16), "WEBPVP8X");
    assert.ok(data[20] & 0x10, "Expected alpha: " + url);
    assert.equal(data[20] & 0x02, 0, "Expected a nonanimated WebP container");
    assert.deepEqual(
      [data.readUIntLE(24, 3) + 1, data.readUIntLE(27, 3) + 1],
      pack.dimensions,
    );
    assert.equal(
      createHash("sha256").update(data).digest("hex"),
      sha,
      "Asset digest mismatch: " + url,
    );
    return length;
  };
  const directory = resolve(publicRoot, "art", pack.directory);
  assert.ok((await lstat(directory)).isDirectory());
  assert.deepEqual((await readdir(directory)).sort(), expected);
  let total = 0;
  for (const [i, url] of urls.entries()) {
    total += await checkFile(publicRoot, url, expected[i]);
    if (distRoot) await checkFile(distRoot, url, expected[i]);
  }
  assert.equal(total, pack.totalBytes);
  if (distRoot) {
    const source = await readFile(resolve(distRoot, "sw.js"), "utf8");
    // Match the existing offline builder's first-line data declaration; never
    // evaluate service-worker code as part of an asset verification.
    const match =
      /^const CACHE="lingotrip-(?:v2-)?[a-f0-9]+", FILES=(\[[^\n]*\]);/u.exec(
        source,
      );
    assert.ok(match, "Missing offline precache data");
    const entries = JSON.parse(match[1]);
    for (const url of urls) {
      assert.equal(
        entries.filter((candidate) => candidate === url).length,
        1,
        "Expected exactly one precache entry for " + url,
      );
    }
  }
  return { kind, urls, bytes: total };
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  const [kind, publicRoot, distRoot] = process.argv.slice(2);
  assert.ok(
    kind && publicRoot,
    "Usage: node scripts/check-life-wardrobe-assets.mjs <portrait|walk|walkHd> <public-dir> [dist-dir]",
  );
  const verified = await verifyWardrobe(publicRoot, kind, distRoot);
  process.stdout.write(JSON.stringify(verified, null, 2) + "\n");
}

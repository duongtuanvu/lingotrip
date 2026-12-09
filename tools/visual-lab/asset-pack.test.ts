import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";
import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
const validatorURL = new URL("./validate-visual-assets.mjs", import.meta.url);
const { validateAssetPack } = await import(validatorURL.href);

function chunk(kind: string, payload = Buffer.alloc(0)) {
  const size = Buffer.alloc(4);
  size.writeUInt32BE(payload.length);
  const content = Buffer.concat([Buffer.from(kind), payload]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(content));
  return Buffer.concat([size, content, crc]);
}

function png(width: number, height: number) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6], 8); // RGBA, 8-bit.
  const scanlines = Buffer.alloc((width * 4 + 1) * height);
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(scanlines)),
    chunk("IEND"),
  ]);
}

function fingerprint(bytes: Buffer) {
  return {
    bytes: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
}

async function fixture(t: TestContext, bytes = png(8, 4), extension = "png") {
  const root = await mkdtemp(join(tmpdir(), "lingotrip-visual-assets-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "textures"));
  const path = `textures/roadside.${extension}`;
  await writeFile(join(root, path), bytes);
  const entry = {
    id: "adult.walk",
    texture: path,
    ...fingerprint(bytes),
    frame: { width: 4, height: 4 },
    anchor: { x: 2, y: 4 },
    collisionFootprint: null as null | {
      x: number;
      y: number;
      width: number;
      depth: number;
    },
    interactionFootprint: { x: -0.5, y: 0, width: 1, depth: 1 },
    provenance: {
      kind: "original",
      credit: "LingoTrip test fixture",
      license: "Repository test-only original",
      source: "Procedural, no provider",
      version: "1",
    },
    animations: [
      { key: "walk-e", frames: [0, 1, 0], frameRate: 10, repeat: -1 },
    ],
  };
  const manifest = {
    schemaVersion: 1,
    packId: "soft-modern",
    budgetBytes: 1000,
    assets: [entry],
  };
  const manifestPath = join(root, "manifest.json");
  const run = async () => {
    await writeFile(manifestPath, JSON.stringify(manifest));
    return validateAssetPack(manifestPath);
  };
  return { root, path, manifest, manifestPath, entry, run, bytes };
}

test("normalizes sheet animations, world footprints and foot-point origin", async (t) => {
  const { run, entry, bytes } = await fixture(t);
  const result = await run();
  assert.equal(result.totalTextureBytes, bytes.length);
  assert.equal(result.totalTexturePixels, 32);
  const [asset] = result.assets;
  assert.equal(asset.type, "spritesheet");
  assert.deepEqual(asset.frameConfig, { frameWidth: 4, frameHeight: 4 });
  assert.deepEqual(asset.origin, { x: 0.5, y: 1 });
  assert.deepEqual(asset.interactionFootprint, entry.interactionFootprint);
  assert.deepEqual(asset.animations[0], {
    key: "soft-modern:adult.walk:walk-e",
    frames: [0, 1, 0].map((frame) => ({
      key: "soft-modern:adult.walk",
      frame,
    })),
    frameRate: 10,
    repeat: -1,
  });
});

test("allows shared files while counting unique bytes and separate stable IDs", async (t) => {
  const { manifest, entry, run, bytes } = await fixture(t);
  manifest.assets.push({ ...entry, id: "npc.walk" });
  const result = await run();
  assert.equal(result.totalTextureBytes, bytes.length);
  assert.equal(result.assets.length, 2);
  manifest.assets[1].id = entry.id;
  await assert.rejects(run(), /duplicate asset ID/);
});

test("rejects paths outside textures and symlinks even if in the pack", async (t) => {
  const { run, root, entry, path } = await fixture(t);
  for (const unsafe of [
    "../x.png",
    "/textures/x.png",
    "textures/../x.png",
    "textures/%2e%2e/x.png",
    "textures\\x.png",
    "https://example.org/x.png",
    "textures/x.svg",
  ]) {
    entry.texture = unsafe;
    await assert.rejects(run(), /relative textures/u);
  }
  entry.texture = "textures/link.png";
  await symlink(join(root, path), join(root, entry.texture));
  await assert.rejects(run(), /symlinks/u);
  await symlink(join(root, "textures"), join(root, "textures/alias"));
  entry.texture = "textures/alias/roadside.png";
  await assert.rejects(run(), /symlinks/u);
});

test("checks actual bytes and hash and rejects an aggregate pack overrun", async (t) => {
  const { run, root, entry, bytes, manifest } = await fixture(t);
  entry.bytes--;
  await assert.rejects(run(), /declared bytes differ from actual/u);
  entry.bytes++;
  entry.sha256 = "0".repeat(64);
  await assert.rejects(run(), /digest differs/u);
  Object.assign(entry, fingerprint(bytes));
  await writeFile(join(root, "textures/another.png"), bytes);
  manifest.assets.push({
    ...entry,
    id: "npc",
    texture: "textures/another.png",
  });
  manifest.budgetBytes = bytes.length + 1;
  await assert.rejects(run(), /exceed budget/u);
});

test("rejects invalid provenance, geometry and animation bounds", async (t) => {
  const { run, entry } = await fixture(t);
  entry.provenance.license = "";
  await assert.rejects(run(), /provenance.license/u);
  entry.provenance.license = "Original";
  entry.anchor.x = 4.1;
  await assert.rejects(run(), /anchor.x/u);
  entry.anchor.x = 2;
  entry.collisionFootprint = { x: 0, y: 0, width: 0, depth: 1 };
  await assert.rejects(run(), /collisionFootprint.width/u);
  entry.collisionFootprint.width = 1;
  entry.frame.width = 3;
  await assert.rejects(run(), /tile into complete frames/u);
  entry.frame.width = 4;
  entry.animations[0].frames.push(2);
  await assert.rejects(run(), /frames\[3\]/u);
});

test("accepts a static WebP, rejects a PNG with corrupted container", async (t) => {
  // Real one-pixel compressed VP8 image, not just a header.
  const webp = Buffer.from(
    "UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA",
    "base64",
  );
  const f = await fixture(t, webp, "webp");
  f.entry.frame = { width: 1, height: 1 };
  f.entry.anchor = { x: 0.5, y: 1 };
  f.entry.animations[0].frames = [0];
  const report = await f.run();
  assert.equal(report.assets[0].type, "image");
  assert.equal(report.assets[0].frameConfig, undefined);
  const invalid = png(8, 4);
  invalid[30] ^= 1;
  const broken = await fixture(t, invalid);
  await assert.rejects(broken.run(), /checksum/u);
});

test("CLI emits JSON for a valid pack and stays quiet on stdout when rejected", async (t) => {
  const { manifestPath, run } = await fixture(t);
  await run();
  const cli = fileURLToPath(validatorURL);
  const valid = spawnSync(process.execPath, [cli, manifestPath], {
    encoding: "utf8",
  });
  assert.equal(valid.status, 0, valid.stderr);
  assert.equal(JSON.parse(valid.stdout).schemaVersion, 1);
  const invalid = spawnSync(process.execPath, [cli, manifestPath, "1"], {
    encoding: "utf8",
  });
  assert.equal(invalid.status, 1);
  assert.equal(invalid.stdout, "");
  assert.match(invalid.stderr, /rejected/u);
});

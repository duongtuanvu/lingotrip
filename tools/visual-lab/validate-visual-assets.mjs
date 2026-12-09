import { Buffer } from "node:buffer";
import process from "node:process";
import console from "node:console";
import { createHash } from "node:crypto";
import { lstat, readFile, realpath } from "node:fs/promises";
import { join, resolve, dirname, basename } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { crc32 } from "node:zlib";

const idPattern = /^[a-z][a-z0-9]*(?:[-.][a-z0-9]+)*$/u;
const pathPattern =
  /^textures\/(?:[a-z0-9][a-z0-9_-]*\/)*[a-z0-9][a-z0-9_.-]*\.(?:png|webp)$/u;
const pngSignature = Buffer.from("89504e470d0a1a0a", "hex");
const maxFileBytes = 16 * 1024 * 1024;
const maxManifestBytes = 1024 * 1024;
const maxTextureSize = 4096;
const maxPixels = 4096 * 4096;

function requireValue(condition, at, message) {
  if (!condition) throw new Error(`${at}: ${message}`);
}

function object(value, at) {
  requireValue(
    value !== null && typeof value === "object" && !Array.isArray(value),
    at,
    "expected an object",
  );
  return value;
}

function string(value, at, maxLength = 200) {
  requireValue(
    typeof value === "string" &&
      value.trim() === value &&
      value.length > 0 &&
      value.length <= maxLength &&
      !/[\p{Cc}]/u.test(value),
    at,
    "expected nonempty trimmed text",
  );
  return value;
}

function integer(value, min, max, at) {
  requireValue(
    Number.isSafeInteger(value) && value >= min && value <= max,
    at,
    `expected an integer in [${min}, ${max}]`,
  );
  return value;
}

function number(value, min, max, at) {
  requireValue(
    Number.isFinite(value) && value >= min && value <= max,
    at,
    `expected a finite number in [${min}, ${max}]`,
  );
  return value;
}

function id(value, at) {
  requireValue(idPattern.test(string(value, at, 80)), at, "invalid stable ID");
  return value;
}

function dimensions(bytes, path) {
  if (path.endsWith(".png")) {
    requireValue(
      bytes.length >= 33 &&
        bytes.subarray(0, 8).equals(pngSignature) &&
        bytes.readUInt32BE(8) === 13 &&
        bytes.toString("ascii", 12, 16) === "IHDR",
      path,
      "invalid PNG header",
    );
    let offset = 8;
    let imageData = false;
    while (offset + 12 <= bytes.length) {
      const size = bytes.readUInt32BE(offset);
      const end = offset + 8 + size;
      requireValue(end + 4 <= bytes.length, path, "truncated PNG chunk");
      const kind = bytes.toString("ascii", offset + 4, offset + 8);
      requireValue(
        crc32(bytes.subarray(offset + 4, end)) === bytes.readUInt32BE(end),
        path,
        "PNG chunk checksum mismatch",
      );
      requireValue(
        !["acTL", "fcTL", "fdAT"].includes(kind),
        path,
        "use a static texture, not animated PNG",
      );
      if (kind === "IDAT" && size > 0) imageData = true;
      if (kind === "IEND") {
        requireValue(
          size === 0 && end + 4 === bytes.length && imageData,
          path,
          "invalid PNG end or missing image data",
        );
        return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
      }
      offset = end + 4;
    }
    throw new Error(`${path}: missing PNG end`);
  }

  requireValue(
    bytes.length >= 20 &&
      bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WEBP" &&
      bytes.readUInt32LE(4) + 8 === bytes.length,
    path,
    "invalid WebP header",
  );
  let canvas;
  let image;
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const chunk = bytes.toString("ascii", offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    const start = offset + 8;
    const end = start + size;
    const next = end + (size % 2);
    requireValue(next <= bytes.length, path, "truncated WebP chunk");
    requireValue(
      chunk !== "ANIM" && chunk !== "ANMF",
      path,
      "use a static texture, not animated WebP",
    );
    if (chunk === "VP8X") {
      requireValue(offset === 12 && size === 10, path, "invalid VP8X chunk");
      requireValue(
        (bytes[start] & 0x02) === 0,
        path,
        "use a static texture, not animated WebP",
      );
      canvas = [
        bytes.readUIntLE(start + 4, 3) + 1,
        bytes.readUIntLE(start + 7, 3) + 1,
      ];
    } else if (chunk === "VP8L") {
      requireValue(
        !image && size >= 5 && bytes[start] === 0x2f,
        path,
        "invalid VP8L header",
      );
      const bits = bytes.readUInt32LE(start + 1);
      image = [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
    } else if (chunk === "VP8 ") {
      requireValue(
        !image &&
          size >= 10 &&
          (bytes[start] & 1) === 0 &&
          bytes[start + 3] === 0x9d &&
          bytes[start + 4] === 1 &&
          bytes[start + 5] === 0x2a,
        path,
        "invalid VP8 header",
      );
      image = [
        bytes.readUInt16LE(start + 6) & 0x3fff,
        bytes.readUInt16LE(start + 8) & 0x3fff,
      ];
    }
    offset = next;
  }
  requireValue(
    offset === bytes.length &&
      image &&
      (!canvas || canvas.every((value, index) => value === image[index])),
    path,
    "invalid WebP canvas or missing image frame",
  );
  return image;
}

async function fileBeneath(root, relative, maximum) {
  // All paths are relative to a canonical pack root. Reject even an in-pack
  // symlink so publishing the pack cannot silently point to a different file.
  const segments = relative.split("/");
  let path = root;
  for (const [index, segment] of segments.entries()) {
    path = join(path, segment);
    const stat = await lstat(path);
    const last = index === segments.length - 1;
    requireValue(
      last ? stat.isFile() : stat.isDirectory(),
      relative,
      "expected a regular file/directory (symlinks are not allowed)",
    );
    if (last) {
      integer(stat.size, 1, maximum, `${relative}.bytes`);
    }
  }
  requireValue((await realpath(path)) === path, relative, "file escapes pack");
  const bytes = await readFile(path);
  integer(bytes.length, 1, maximum, `${relative}.bytes`);
  return bytes;
}

function footprint(value, at) {
  const { x, y, width, depth } = object(value, at);
  return {
    x: number(x, -1024, 1024, `${at}.x`),
    y: number(y, -1024, 1024, `${at}.y`),
    width: number(width, 0.001, 1024, `${at}.width`),
    depth: number(depth, 0.001, 1024, `${at}.depth`),
  };
}

function provenance(value, at) {
  const { kind, credit, license, source, version } = object(value, at);
  requireValue(
    ["original", "licensed", "generated"].includes(kind),
    `${at}.kind`,
    "expected original, licensed or generated",
  );
  return {
    kind,
    credit: string(credit, `${at}.credit`),
    license: string(license, `${at}.license`),
    source: string(source, `${at}.source`, 600),
    version: string(version, `${at}.version`),
  };
}

function animationList(value, frameCount, at) {
  requireValue(
    Array.isArray(value) && value.length <= 128,
    at,
    "expected an array of at most 128 animations",
  );
  const seen = new Set();
  return value.map((entry, index) => {
    const loc = `${at}[${index}]`;
    const { key, frames, frameRate, repeat } = object(entry, loc);
    id(key, `${loc}.key`);
    requireValue(!seen.has(key), loc, "duplicate animation key");
    seen.add(key);
    requireValue(
      Array.isArray(frames) && frames.length >= 1 && frames.length <= 128,
      `${loc}.frames`,
      "expected 1–128 row-major Phaser frame indices",
    );
    return {
      key,
      frames: frames.map((frame, i) =>
        integer(frame, 0, frameCount - 1, `${loc}.frames[${i}]`),
      ),
      frameRate: integer(frameRate, 1, 60, `${loc}.frameRate`),
      repeat: integer(repeat, -1, 99, `${loc}.repeat`),
    };
  });
}

/**
 * Validate a local, not concurrently modified, single-provider-neutral pack.
 * Returns normalized Phaser load descriptors with verified size and digest.
 * All provenance claims still require human review; this does not decode pixels.
 */
export async function validateAssetPack(manifestPath, { maxPackBytes } = {}) {
  const path = resolve(manifestPath);
  const root = await realpath(dirname(path));
  const raw = await fileBeneath(root, basename(path), maxManifestBytes);
  const manifest = object(JSON.parse(raw.toString("utf8")), "manifest");
  requireValue(manifest.schemaVersion === 1, "schemaVersion", "expected 1");
  const packId = id(manifest.packId, "packId");
  const packBudget = integer(
    manifest.budgetBytes,
    1,
    64 * 1024 * 1024,
    "budgetBytes",
  );
  const effectiveBudget =
    maxPackBytes === undefined
      ? packBudget
      : Math.min(
          packBudget,
          integer(maxPackBytes, 1, 64 * 1024 * 1024, "maxPackBytes"),
        );
  requireValue(
    Array.isArray(manifest.assets) &&
      manifest.assets.length >= 1 &&
      manifest.assets.length <= 256,
    "assets",
    "expected 1–256 assets",
  );

  const keys = new Set();
  const textures = new Map();
  const assets = [];
  let totalTextureBytes = 0;
  let totalTexturePixels = 0;

  for (const [index, asset] of manifest.assets.entries()) {
    const loc = `assets[${index}]`;
    const spec = object(asset, loc);
    const assetId = id(spec.id, `${loc}.id`);
    requireValue(!keys.has(assetId), loc, "duplicate asset ID");
    keys.add(assetId);
    const texture = string(spec.texture, `${loc}.texture`, 240);
    requireValue(
      pathPattern.test(texture),
      `${loc}.texture`,
      "expected a relative textures/ PNG or WebP path",
    );
    const expectedBytes = integer(spec.bytes, 1, maxFileBytes, `${loc}.bytes`);
    const sha256 = string(spec.sha256, `${loc}.sha256`, 64);
    requireValue(
      /^[0-9a-f]{64}$/u.test(sha256),
      `${loc}.sha256`,
      "expected a lowercase SHA-256 digest",
    );
    if (!textures.has(texture)) {
      const bytes = await fileBeneath(
        root,
        texture,
        Math.min(maxFileBytes, effectiveBudget),
      );
      const [width, height] = dimensions(bytes, texture);
      integer(width, 1, maxTextureSize, `${loc}.textureWidth`);
      integer(height, 1, maxTextureSize, `${loc}.textureHeight`);
      totalTextureBytes += bytes.length;
      totalTexturePixels += width * height;
      requireValue(
        totalTextureBytes <= effectiveBudget,
        "budgetBytes",
        `texture bytes ${totalTextureBytes} exceed budget ${effectiveBudget}`,
      );
      requireValue(
        totalTexturePixels <= maxPixels,
        "textures",
        "texture pixel budget exceeded",
      );
      textures.set(texture, {
        bytes: bytes.length,
        sha256: createHash("sha256").update(bytes).digest("hex"),
        width,
        height,
      });
    }
    const actual = textures.get(texture);
    requireValue(
      actual.bytes === expectedBytes,
      `${loc}.bytes`,
      `declared bytes differ from actual ${actual.bytes}`,
    );
    requireValue(
      actual.sha256 === sha256,
      `${loc}.sha256`,
      "digest differs from file",
    );
    const frame = object(spec.frame, `${loc}.frame`);
    const frameWidth = integer(
      frame.width,
      1,
      actual.width,
      `${loc}.frame.width`,
    );
    const frameHeight = integer(
      frame.height,
      1,
      actual.height,
      `${loc}.frame.height`,
    );
    requireValue(
      actual.width % frameWidth === 0 && actual.height % frameHeight === 0,
      `${loc}.frame`,
      "texture must tile into complete frames without spacing",
    );
    const frameCount =
      (actual.width / frameWidth) * (actual.height / frameHeight);
    integer(frameCount, 1, 4096, `${loc}.frameCount`);
    const anchor = object(spec.anchor, `${loc}.anchor`);
    const anchorX = number(anchor.x, 0, frameWidth, `${loc}.anchor.x`);
    const anchorY = number(anchor.y, 0, frameHeight, `${loc}.anchor.y`);
    const animation = animationList(
      spec.animations ?? [],
      frameCount,
      `${loc}.animations`,
    );
    const key = `${packId}:${assetId}`;

    assets.push({
      id: assetId,
      type: frameCount === 1 ? "image" : "spritesheet",
      key,
      // Consumers resolve this URL relative to their own isolated preview.
      path: texture,
      bytes: actual.bytes,
      sha256: actual.sha256,
      width: actual.width,
      height: actual.height,
      ...(frameCount > 1 ? { frameConfig: { frameWidth, frameHeight } } : {}),
      frameCount,
      origin: { x: anchorX / frameWidth, y: anchorY / frameHeight },
      collisionFootprint:
        spec.collisionFootprint === null
          ? null
          : footprint(spec.collisionFootprint, `${loc}.collisionFootprint`),
      interactionFootprint:
        spec.interactionFootprint === null
          ? null
          : footprint(spec.interactionFootprint, `${loc}.interactionFootprint`),
      provenance: provenance(spec.provenance, `${loc}.provenance`),
      animations: animation.map(
        ({ key: animationKey, frames, frameRate, repeat }) => ({
          key: `${key}:${animationKey}`,
          frames:
            frameCount === 1
              ? [{ key }]
              : frames.map((frame) => ({ key, frame })),
          frameRate,
          repeat,
        }),
      ),
    });
  }

  return {
    schemaVersion: 1,
    packId,
    budgetBytes: effectiveBudget,
    totalTextureBytes,
    totalTexturePixels,
    assets,
  };
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  try {
    const [manifestPath, maxBytes, ...rest] = process.argv.slice(2);
    if (!manifestPath || rest.length > 0) {
      throw new Error(
        `Usage: node ${basename(fileURLToPath(import.meta.url))} <manifest.json> [maxTextureBytes]`,
      );
    }
    const report = await validateAssetPack(manifestPath, {
      maxPackBytes: maxBytes === undefined ? undefined : Number(maxBytes),
    });
    process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  } catch (error) {
    console.error(`Visual asset pack rejected: ${error.message}`);
    process.exitCode = 1;
  }
}

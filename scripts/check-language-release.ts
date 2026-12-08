import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { buildRelease, releaseInput } from "../packages/language/release.ts";
const release = await buildRelease(releaseInput, new Date().toISOString());
for (const { record } of release.records.values()) {
  if (record.kind !== "audio") continue;
  const { assetPath, digest } = record.payload;
  if (
    !/^\/audio\/[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.(mp3|ogg|wav)$/u.test(assetPath)
  )
    throw new Error("INVALID_AUDIO_PATH:" + record.id);
  const bytes = await readFile("apps/web/public" + assetPath);
  if (createHash("sha256").update(bytes).digest("hex") !== digest)
    throw new Error("INVALID_AUDIO_DIGEST:" + record.id);
}
console.log(
  `Language release schema: manifest ${release.version}, ${release.records.size} published revisions`,
);

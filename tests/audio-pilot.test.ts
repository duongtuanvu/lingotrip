import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import test from "node:test";
import {
  buildRelease,
  locatePointRelease,
  releaseInput,
} from "../packages/language/release.ts";
import { sourceAllows, sourcesById } from "../packages/language/sources.ts";

test("all first-party served recordings match the word, license and pinned bytes", async () => {
  const manifest = await buildRelease(releaseInput, "2026-12-08T00:00:00Z");
  for (const [scene, point, id, transcription] of [
    ["market", "produce-sign", "apple", "苹果"],
    ["dongcheng", "li", "excuse-me", "请问"],
    ["market", "produce-sign", "fruit", "水果"],
    ["convenience", "labels", "tea", "茶"],
    ["convenience", "snack-shelf", "service-cow-milk", "牛奶"],
    ["convenience", "snack-shelf", "service-bread", "面包"],
  ]) {
    const group = locatePointRelease(manifest, "zh-Hans-CN", scene, point);
    const term = group.find((r) => r.id === id);
    assert.equal(term?.kind, "vocabulary");
    const linked = group.find((p) =>
      term.payload.pronunciations.some(
        (ref) => ref.id === p.id && ref.version === p.version,
      ),
    );
    assert.equal(linked?.kind, "pronunciation");
    const track = group.find((p) =>
      linked.payload.audio.some(
        (ref) => ref.id === p.id && ref.version === p.version,
      ),
    );
    assert.equal(track?.kind, "audio");
    assert.equal(track.payload.transcript, transcription);
    const file = readFileSync("apps/web/public" + track.payload.assetPath);
    assert.equal(
      createHash("sha256").update(file).digest("hex"),
      track.payload.digest,
    );
    const [ref] = track.sourceRefs;
    const source = sourcesById.get(ref.sourceId);
    assert.equal(source?.audio, "verified");
    assert.ok(
      sourceAllows(source, track.language, ref.sourceVersion, ref.field),
    );
    assert.match(
      ref.locator,
      /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/u,
    );
  }
});

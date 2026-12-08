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
    ["restaurant", "protein-table", "daily-fish", "鱼"],
    ["dongzhimen", "rail-network", "journey-station", "车站"],
    ["hutong", "welcome-card", "journey-thank-you", "谢谢"],
    ["hutong", "daily-clock", "journey-evening", "晚上"],
    ["courtyard", "intro-sign", "public-i", "我"],
    ["courtyard", "intro-sign", "public-you", "你"],
    ["station", "wait-room", "public-store", "商店"],
    ["courtyard", "day-calendar", "public-school", "学校"],
    ["courtyard", "day-calendar", "public-today", "今天"],
    ["courtyard", "day-calendar", "public-tomorrow", "明天"],
    ["station", "rail-ticket-window", "public-train-rail", "火车"],
    ["station", "departure-clock", "public-time", "时间"],
    ["courtyard", "people-board", "public-teacher", "老师"],
    ["courtyard", "people-board", "public-student", "学生"],
    ["courtyard", "intro-sign", "public-given-name", "名字"],
    ["courtyard", "greeting-bench", "public-goodbye", "再见"],
    ["courtyard", "family-picture", "facilities-dad", "爸爸"],
    ["courtyard", "family-picture", "facilities-mom", "妈妈"],
    ["courtyard", "family-picture", "facilities-younger-sister", "妹妹"],
    ["courtyard", "people-board", "public-friend", "朋友"],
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

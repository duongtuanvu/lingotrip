import test from "node:test";
import assert from "node:assert/strict";
import { findLocalVoice } from "../apps/web/src/local-voice.ts";

test("selects an installed mainland Mandarin voice instead of a remote or incorrect dialect voice", () => {
  const remote = { lang: "zh-Hans-CN", localService: false, default: true };
  const cantonese = { lang: "zh-HK", localService: true, default: true };
  const english = { lang: "en-US", localService: true, default: true };
  const matching = { lang: "zh_CN", localService: true, default: false };
  assert.equal(
    findLocalVoice([remote, cantonese, english, matching], "zh-Hans-CN"),
    matching,
  );
  assert.equal(
    findLocalVoice([remote, cantonese, english], "zh-Hans-CN"),
    undefined,
  );
});

test("prefers the exact locale and then the default installed voice for that locale", () => {
  const alias = { lang: "zh-CN", localService: true, default: true };
  const exact = { lang: "zh-Hans-CN", localService: true, default: false };
  const preferred = { ...exact, default: true };
  assert.equal(
    findLocalVoice([alias, exact, preferred], "zh-Hans-CN"),
    preferred,
  );
  assert.equal(findLocalVoice([alias, exact], "zh-Hans-CN"), exact);
});

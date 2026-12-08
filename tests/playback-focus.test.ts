import assert from "node:assert/strict";
import { test } from "node:test";
import {
  claimPlayback,
  releasePlayback,
} from "../apps/web/src/playback-focus.ts";

test("starting another voice cancels the old one and stale events do not clear the new owner", () => {
  const word = Symbol("word"),
    example = Symbol("example"),
    npc = Symbol("npc");
  const stopped: string[] = [];
  claimPlayback(word, () => {
    stopped.push("word");
    releasePlayback(word);
  });
  claimPlayback(example, () => stopped.push("example"));
  releasePlayback(word);
  claimPlayback(npc, () => stopped.push("npc"));
  assert.deepEqual(stopped, ["word", "example"]);
  claimPlayback(npc, () => stopped.push("new handler"));
  assert.deepEqual(stopped, ["word", "example"]);
  releasePlayback(npc);
});

import test from "node:test";
import assert from "node:assert/strict";
import { talkPose } from "./attendant-talk.ts";
import meta from "./authoring/attendant-talk/attendant-talk-metadata.json" with { type: "json" };
test("one silent deterministic talk cue settles to normal idle after five frames", () => {
  assert.equal(talkPose(-1), 0);
  assert.equal(talkPose(169.99), 0);
  assert.equal(talkPose(170), 1);
  assert.equal(talkPose(325), 2);
  assert.equal(talkPose(455), 3);
  assert.equal(talkPose(620), 4);
  assert.equal(talkPose(790), undefined);
});
test("cue shares original exact anchor and unchanged grounded soles", () => {
  assert.deepEqual(meta.groundPx, [136, 247.2053]);
  assert(meta.neutralAlphaMatchesExistingLab);
  for (const frame of meta.frames) assert.deepEqual(frame.floorSoleM, [0, 0]);
});

import test from "node:test";
import assert from "node:assert/strict";
import { phonePose, phoneReadFrame, phoneTuckFrame } from "./phone-study.ts";
import source from "./authoring/phone/phone-action-metadata.json" with { type: "json" };

test("authored phone display has deterministic independent open/close poses", () => {
  assert.equal(phonePose("opening", 0), 0);
  assert.equal(phonePose("opening", 360), phoneReadFrame);
  assert.equal(phonePose("opening", 810), 3);
  assert.equal(phonePose("opening", 2000), undefined);
  assert.equal(phonePose("closing", 0), 4);
  assert.equal(phonePose("closing", 180), phoneTuckFrame);
  assert.equal(phonePose("closing", 360), undefined);
});
test("all known lightweight phone and hand sheets share the original floor anchor", () => {
  assert.deepEqual(source.actorGroundPx, [136, 247.2053]);
  assert.deepEqual(source.projection, {
    azimuth: 45,
    elevation: 30,
    orthoScaleM: 2.71,
  });
  for (const frame of source.frames) {
    assert.deepEqual(
      frame.contacts.map(({ footM }) => footM),
      [
        [-0.116, -0.154, 0.047],
        [0.116, -0.154, 0.047],
      ],
    );
  }
  assert.equal(
    source.assets.reduce((s, a) => s + a.bytes, 0),
    35008,
  );
});

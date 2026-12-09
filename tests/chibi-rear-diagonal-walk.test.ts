import test from "node:test";
import assert from "node:assert/strict";
import {
  chibiRearDiagonalAtlas,
  chibiRearDiagonalFrames,
  rearDiagonalFrame,
} from "../apps/web/src/chibi-rear-diagonal-walk.ts";
import { idleWalk } from "../apps/web/src/chibi-walk.ts";

test("rear-facing diagonal frames are bounded and leave other movement sectors alone", () => {
  for (const [index, frame] of chibiRearDiagonalFrames.entries()) {
    assert.ok(frame.x + frame.width <= chibiRearDiagonalAtlas.width);
    assert.ok(frame.y + frame.height <= chibiRearDiagonalAtlas.height);
    const pose = {
      ...idleWalk,
      travel: 0.21 * index + 0.05,
      frame: Math.floor(index / 2),
    };
    assert.equal(
      rearDiagonalFrame("traveler-female", pose, { x: 3, y: -2.1 }),
      frame.name,
    );
    assert.equal(
      rearDiagonalFrame("traveler-female", pose, { x: -3, y: -2.1 }),
      frame.name,
    );
    for (const delta of [
      { x: 3, y: 0 },
      { x: 0, y: 3 },
      { x: 3, y: 2.1 },
    ])
      assert.equal(
        rearDiagonalFrame("traveler-female", pose, delta),
        undefined,
      );
    assert.equal(
      rearDiagonalFrame("traveler-male", pose, { x: 3, y: -2.1 }),
      frame.name,
    );
    assert.equal(
      rearDiagonalFrame("player-moss", pose, { x: 3, y: -2.1 }),
      undefined,
    );
  }
  assert.equal(
    rearDiagonalFrame("traveler-female", idleWalk, { x: 3, y: -2.1 }),
    undefined,
  );
});

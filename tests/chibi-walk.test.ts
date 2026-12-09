import test from "node:test";
import assert from "node:assert/strict";
import {
  advanceWalk,
  chibiWalkAtlas,
  chibiWalkFrames,
  chibiWalkRow,
  idleWalk,
} from "../apps/web/src/chibi-walk.ts";

test("chibi atlas frame rectangles remain inside the packed image", () => {
  assert.equal(chibiWalkFrames.length, 16);
  for (const frame of chibiWalkFrames) {
    assert.ok(frame.x >= 0 && frame.y >= 0);
    assert.ok(frame.x + frame.width <= chibiWalkAtlas.width);
    assert.ok(frame.y + frame.height <= chibiWalkAtlas.height);
  }
  assert.equal(chibiWalkRow("traveler-female", true), 3);
  assert.equal(chibiWalkRow("traveler-male", false), 0);
  assert.equal(chibiWalkRow("player", false), undefined);
});

test("walk uses distance rather than frame count and settles on an idle pose", () => {
  const head = advanceWalk(idleWalk, { x: 3, y: -4 }, 0.2, false);
  assert.equal(head.frame, 0);
  assert.equal(head.back, true);
  const next = advanceWalk(head, { x: -2, y: 0 }, 0.3, false);
  assert.equal(next.frame, 1);
  assert.equal(next.back, true);
  assert.equal(next.left, true);
  assert.deepEqual(advanceWalk(next, { x: 0, y: 0 }, 0, false), {
    back: true,
    left: true,
    travel: 0,
  });
  assert.deepEqual(advanceWalk(next, { x: 4, y: 4 }, 0.2, true), {
    back: false,
    left: false,
    travel: 0,
  });
});

test("market lab centers strict vertical movement without breaking diagonal mirrors or legacy", () => {
  const left = advanceWalk(idleWalk, { x: -3, y: 0 }, 0.4, false, true);
  const up = advanceWalk(left, { x: -0.1, y: -3 }, 0.4, false, true);
  assert.equal(up.left, false);
  assert.equal(up.back, true);
  const down = advanceWalk(left, { x: -0.1, y: 3 }, 0.4, true, true);
  assert.deepEqual(down, idleWalk);
  assert.equal(
    advanceWalk(left, { x: -3, y: -(3 * 1.4) }, 0.4, false, true).left,
    true,
  );
  assert.equal(advanceWalk(left, { x: -0.1, y: -3 }, 0.4, false).left, true);
});

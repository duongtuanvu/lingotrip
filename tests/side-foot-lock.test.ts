import test from "node:test";
import assert from "node:assert/strict";
import {
  advanceSideFootLock,
  restFootLock,
  sideFootLockPilot,
} from "../apps/web/src/side-foot-lock.ts";

test("support correction reduces slide without silently altering world positions", () => {
  let state = advanceSideFootLock(
    restFootLock,
    0,
    { support: 0, dx: 10, left: false },
    16,
  );
  assert.equal(state.anchor, 10);
  assert.equal(state.offset, 0);
  state = advanceSideFootLock(state, 8, { support: 0, dx: 5, left: false }, 16);
  assert.equal(state.offset, -3);
  const old = state;
  state = advanceSideFootLock(
    state,
    30,
    { support: 0, dx: -5, left: false },
    16,
  );
  assert.ok(state.offset < old.offset);
  assert.ok(Math.abs(state.offset - old.offset) <= 16 * 0.26 + 0.01);
  assert.ok(Math.abs(state.offset) <= 14);
  assert.ok(Math.abs(25 + state.offset - 10) < 15);
});

test("left direction, support changes and idle release are bounded", () => {
  const p = advanceSideFootLock(
    restFootLock,
    0,
    { support: 1, dx: -10, left: true },
    16,
  );
  const moving = advanceSideFootLock(
    p,
    -20,
    { support: 1, dx: -4, left: true },
    16,
  );
  assert.ok(moving.offset > 0);
  const turned = advanceSideFootLock(
    moving,
    -20,
    { support: 1, dx: 10, left: false },
    16,
  );
  assert.equal(turned.anchor, -10);
  const stopped = advanceSideFootLock(turned, -20, undefined, 16);
  assert.equal(stopped.anchor, undefined);
  assert.equal(stopped.offset, 0);
  assert.equal(sideFootLockPilot("?walkLab=side"), false);
  assert.equal(sideFootLockPilot("?plantFeet=1"), true);
});

import assert from "node:assert/strict";
import test from "node:test";
import { canStand, distance } from "../../packages/core/world.ts";
import { roomGeometry, rooms } from "./rooms.ts";
import {
  advanceStreetStroll,
  createStreetStroll,
  streetStrollLane,
} from "./street-stroll-model.ts";

const world = roomGeometry(rooms.street);
test("pedestrian follows the actual sidewalk both ways without occupying portal approaches", () => {
  let state = createStreetStroll(world)!;
  assert.ok(state);
  const walked = { nw: new Set<number>(), se: new Set<number>() };
  let distanceWalked = 0;
  for (let frame = 0; frame < 350; frame++) {
    const next = advanceStreetStroll(state, world, world.spawn, 16.7, true);
    assert.ok(canStand(world, next.at));
    assert.equal(next.at.y, streetStrollLane.west.y);
    const moved = distance(state.at, next.at);
    assert.ok(moved < 0.022);
    for (const portal of rooms.street.props.filter((p) => p.exit))
      assert.ok(distance(portal.approach, next.at) > 0.6);
    if (moved) distanceWalked += moved;
    if (moved && next.frame < 6) walked[next.heading].add(next.frame);
    state = next;
  }
  assert.ok(distanceWalked > 3.4);
  assert.deepEqual([walked.nw.size, walked.se.size], [6, 6]);
});

test("turns off continuously without teleporting and yields close to the player", () => {
  let state = createStreetStroll(world)!;
  for (let i = 0; i < 30; i++)
    state = advanceStreetStroll(state, world, world.spawn, 50, true);
  assert.notEqual(state.at.x, streetStrollLane.west.x);
  for (const [p, motion] of [
    [world.spawn, false],
    [state.at, true],
  ] as const) {
    const next = advanceStreetStroll(state, world, p, 55, motion);
    assert.equal(next.at, state.at);
    assert.equal(next.frame, 6);
  }
});

test("does not create the cosmetic pedestrian when the route has become obstructed", () => {
  const changed = roomGeometry({
    ...rooms.street,
    dividers: [{ left: 5.6, right: 5.9, top: 2.74, bottom: 3.05 }],
  });
  assert.equal(createStreetStroll(changed), undefined);
});

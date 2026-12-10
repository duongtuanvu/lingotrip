import assert from "node:assert/strict";
import test from "node:test";
import { canStand, distance, move, route } from "../../packages/core/world.ts";
import { roomGeometry, rooms } from "./rooms.ts";
import {
  laneClear,
  laneEnd,
  laneLength,
  laneStart,
  sampleRun,
  studyMetersPerSecond,
} from "./run-study.ts";
const park = roomGeometry(rooms.park);
test("park uses one clear southwest straight path with reachable normal staging", () => {
  assert(laneClear(park));
  assert.equal(laneStart.x, laneEnd.x);
  assert(Math.abs(distance(laneEnd, laneStart) - 2.56) < 1e-9);
  let p = park.spawn;
  const points = route(park, p, laneStart);
  assert.deepEqual(points.at(-1), laneStart);
  for (const q of points) {
    assert(canStand(park, q));
    assert(distance(move(park, p, { x: q.x - p.x, y: q.y - p.y }), q) < 1e-7);
    p = q;
  }
  assert(laneLength > 0);
});
test("run samples use authored distance and distinct airborne phase, not faster walk", () => {
  assert(studyMetersPerSecond.run > studyMetersPerSecond.walk);
  assert.deepEqual(sampleRun(0), {
    index: 0,
    visualBacktrack: 0,
    airborne: false,
  });
  assert.equal(sampleRun(0.148).index, 1);
  assert(Math.abs(sampleRun(0.148).visualBacktrack - 0.018) < 1e-9);
  assert.deepEqual(sampleRun(0.59), {
    index: 4,
    visualBacktrack: 0,
    airborne: true,
  });
  assert.equal(sampleRun(0.64).index, 5);
  assert.equal(sampleRun(1.28).index, 0);
});

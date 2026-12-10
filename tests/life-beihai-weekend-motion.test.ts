import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import { beihaiWeekend as walk } from "../packages/core/life-beihai-weekend.ts";
import { canStand, distance } from "../packages/core/world.ts";
import { beihaiPark } from "../apps/web/src/beihai-park.ts";
import {
  initialBeihaiWalkPose,
  moveBeihaiWalker,
  projectBeihaiWalker,
} from "../apps/web/src/life-beihai-weekend-motion.ts";

test("Marta walks on the existing geometry, safely binds the lookout approach and returns", () => {
  const base = beihaiPark(worldById.get(walk.world)!);
  const before = JSON.stringify(base);
  const player = { x: 2.36, y: 10.34 };
  let pose = initialBeihaiWalkPose();
  let frame = moveBeihaiWalker(base, pose, player, 50, true, true);
  assert.equal(frame.pose, pose);
  let observed = 0;
  for (let i = 0; i < 200; i++) {
    frame = moveBeihaiWalker(base, pose, player, 50, true, false);
    pose = frame.pose;
    if (frame.world) {
      observed++;
      assert.ok(canStand(frame.world, player));
    }
  }
  assert.ok(observed > 10);
  assert.ok(distance(pose.at, walk.arrival) < 1e-6);
  assert.deepEqual(
    projectBeihaiWalker(base, pose.at)?.navigation?.approaches[walk.lookout],
    walk.arrivalApproach,
  );
  for (let i = 0; i < 200; i++)
    pose = moveBeihaiWalker(base, pose, player, 50, false, false).pose;
  assert.ok(distance(pose.at, walk.start) < 1e-6);
  assert.equal(JSON.stringify(base), before);
});

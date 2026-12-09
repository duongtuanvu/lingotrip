import test from "node:test";
import assert from "node:assert/strict";
import {
  chibiSideAtlas,
  chibiSideFrames,
  clearSidePilotSegment,
  sideWalkFrame,
} from "../apps/web/src/chibi-side-walk.ts";
import { idleWalk } from "../apps/web/src/chibi-walk.ts";
import { designMarketFloor } from "../apps/web/src/market-floor-plan.ts";
import { worldById } from "../packages/core/content.ts";

test("side pilot walks through eight real atlas cells, with narrow facing and standard fallbacks", () => {
  assert.equal(chibiSideFrames.length, 8);
  assert.equal(new Set(chibiSideFrames.map((f) => f.name)).size, 8);
  for (const [index, frame] of chibiSideFrames.entries()) {
    assert.ok(frame.x >= 0 && frame.x + frame.width <= chibiSideAtlas.width);
    assert.ok(frame.y >= 0 && frame.y + frame.height <= chibiSideAtlas.height);
    const pose = {
      ...idleWalk,
      travel: index * 0.21 + 0.05,
      frame: Math.floor(index / 2),
    };
    assert.equal(
      sideWalkFrame("traveler-female", pose, { x: 3, y: 0 }),
      frame.name,
    );
    assert.equal(
      sideWalkFrame("traveler-female", pose, { x: -3, y: 0.5 }),
      frame.name,
    );
    assert.equal(
      sideWalkFrame("traveler-female", pose, { x: 3, y: 2.1 }),
      undefined,
    );
    assert.equal(
      sideWalkFrame("traveler-male", pose, { x: 3, y: 0 }),
      frame.name,
    );
    assert.equal(sideWalkFrame("player-moss", pose, { x: 3, y: 0 }), undefined);
  }
  assert.equal(
    sideWalkFrame("traveler-female", idleWalk, { x: 3, y: 0 }),
    undefined,
  );
});

test("the pilot only takes a direct walking segment when the world path is clear", () => {
  const world = designMarketFloor(worldById.get("market")!);
  assert.equal(
    clearSidePilotSegment(world, { x: 9, y: 10.25 }, { x: 11, y: 8.25 }),
    true,
  );
  assert.equal(
    clearSidePilotSegment(world, { x: 6.75, y: 9.75 }, { x: 6.75, y: 5.2 }),
    false,
  );
  assert.equal(
    clearSidePilotSegment(world, { x: 4, y: 5 }, { x: 4, y: 0.4 }),
    false,
  );
});

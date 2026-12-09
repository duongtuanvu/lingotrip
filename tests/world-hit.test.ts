import assert from "node:assert/strict";
import test from "node:test";
import { spriteBodyOpaque, worldHit } from "../apps/web/src/world-hit.ts";

const targets = [
  {
    id: "npc",
    badge: { x: 60, y: 50 },
    body: { x: 35, y: 57, width: 50, height: 60 },
  },
  {
    id: "sign",
    badge: { x: 85, y: 81 },
    body: { x: 67, y: 88, width: 36, height: 30 },
  },
];
test("screen hits select visible markers or bodies, while empty floor has no target", () => {
  assert.equal(worldHit({ x: 58, y: 52 }, targets, 1, true), "npc");
  assert.equal(worldHit({ x: 84, y: 80 }, targets, 1, false), "sign");
  assert.equal(worldHit({ x: 56, y: 104 }, targets, 1, true), "npc");
  assert.equal(worldHit({ x: 28, y: 118 }, targets, 1, true), undefined);
  assert.equal(worldHit({ x: 101, y: 105 }, targets, 1, false), undefined);
});
test("touch hit targets expand with scale and the nearest badge wins", () => {
  assert.equal(worldHit({ x: 60, y: 34 }, targets, 1, true), "npc");
  assert.equal(worldHit({ x: 60, y: 34 }, targets, 1, false), undefined);
  assert.equal(worldHit({ x: 84, y: 69 }, targets, 0.8, true), "sign");
});

test("layered input obeys visible depth, skips transparent pixels and leaves explicit badge access", () => {
  const box = { x: 30, y: 32, width: 60, height: 90 };
  const back = { id: "back", badge: { x: 60, y: 8 }, body: box, depth: 100 };
  const leaf = {
    id: "foreground",
    badge: { x: 60, y: 60 },
    body: box,
    depth: 120,
    blocksOnly: true,
    opaqueAt: (p: { x: number }) => p.x > 55,
  };
  assert.equal(
    worldHit({ x: 72, y: 83 }, [back, leaf], 1, false, true),
    undefined,
  );
  assert.equal(
    worldHit({ x: 44, y: 83 }, [back, leaf], 1, false, true),
    "back",
  );
  assert.equal(worldHit({ x: 60, y: 8 }, [back, leaf], 1, true, true), "back");
  assert.equal(
    worldHit({ x: 72, y: 83 }, [leaf, { ...back, depth: 130 }], 1, false, true),
    "back",
  );
});

test("a nearby touch halo cannot steal a visible prop tap in layered mode", () => {
  const visible = {
    id: "fruit",
    badge: { x: 45, y: 20 },
    body: { x: 29, y: 37, width: 52, height: 50 },
    depth: 90,
  };
  const nearby = {
    id: "npc",
    badge: { x: 62, y: 66 },
    body: { x: 95, y: 65, width: 35, height: 50 },
    depth: 95,
  };
  assert.equal(
    worldHit({ x: 45, y: 66 }, [visible, nearby], 0.82, true, true),
    "fruit",
  );
  assert.equal(
    worldHit({ x: 61, y: 65 }, [visible, nearby], 0.82, true, true),
    "npc",
  );
});

test("mirrored NPC frame hit sampling follows the visibly painted pixels", () => {
  const frame = {
    getBounds: () => ({ x: 10, y: 20, width: 100, height: 200 }),
    frame: { realWidth: 50, realHeight: 100, name: "0:1" },
    texture: { key: "npc" },
    scene: {
      textures: {
        getPixelAlpha: (x: number, y: number) =>
          x === 44 && y === 94 ? 255 : 0,
      },
    },
    flipX: true,
    flipY: true,
  } as unknown as Parameters<typeof spriteBodyOpaque>[0];
  assert.ok(spriteBodyOpaque(frame, { x: 20, y: 30 }));
  frame.flipX = false;
  assert.ok(!spriteBodyOpaque(frame, { x: 20, y: 30 }));
  assert.ok(spriteBodyOpaque(frame, { x: 98, y: 30 }));
});

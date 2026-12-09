import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import { route, distance } from "../packages/core/world.ts";
import {
  layerProject,
  layerUnproject,
} from "../apps/web/src/layered-market.ts";
import { sceneLayout } from "../apps/web/src/scene-layout.ts";
import {
  surfaceCamera,
  surfaceProject,
  surfaceScale,
  surfaceUnproject,
  worldSurface,
} from "../apps/web/src/world-perspective.ts";

const guestRoomId = "hotel-guest-room";
const trainRoomId = "dongzhimen-train-vestibule";
const legacyWorlds = [...worldById.values()].filter(
  (w) => w.id !== guestRoomId && w.id !== trainRoomId,
);

test("all fourteen legacy worlds have a real image and invertible projection within their floor", () => {
  assert.equal(worldById.size, 16);
  assert.equal(legacyWorlds.length, 14);
  for (const world of legacyWorlds) {
    const surface = worldSurface(world.id);
    assert.ok(surface && existsSync("apps/web/public" + surface.url), world.id);
    for (let x = 0.25; x < world.width; x += 0.5) {
      for (let y = 0.25; y < world.height; y += 0.5) {
        const screen = surfaceProject({ x, y }, world, surface);
        const back = surfaceUnproject(screen, world, surface);
        assert.ok(back && distance(back, { x, y }) < 1e-8, world.id);
        assert.ok(
          screen.x > 0 && screen.x < surface.width && screen.y < surface.height,
        );
      }
    }
    assert.equal(
      surfaceUnproject(
        { x: surface.center, y: surface.far - 1 },
        world,
        surface,
      ),
      undefined,
    );
    assert.ok(
      surfaceScale(surface.far, surface) < surfaceScale(surface.near, surface),
    );
  }
});

test("all hotspots remain reachable and the camera never shows beyond the image", () => {
  for (const map of legacyWorlds) {
    const world = { ...map, entities: map.entities.filter((e) => e.label) };
    const surface = worldSurface(world.id)!;
    for (const e of world.entities) {
      const path = route(world, world.spawn, e, 1.02);
      assert.ok(
        distance(path.at(-1) ?? world.spawn, e) <= 1.12,
        world.id + ":" + e.id,
      );
    }
    for (const [w, h] of [
      [320, 485],
      [375, 485],
      [810, 540],
      [1150, 647],
      [1600, 900],
    ]) {
      for (const x of [0, surface.width / 2, surface.width]) {
        const cam = surfaceCamera(w, h, surface, x);
        assert.ok(cam.x - w / cam.zoom / 2 >= -1e-9);
        assert.ok(cam.x + w / cam.zoom / 2 <= surface.width + 1e-9);
        assert.ok(cam.y - h / cam.zoom / 2 >= -1e-9);
      }
    }
  }
});

test("new hotel room uses an invertible layered world without requiring a legacy image", () => {
  const room = worldById.get(guestRoomId)!;
  assert.ok(room);
  assert.equal(worldSurface(room.id), undefined);
  assert.equal(sceneLayout(room.id, "").hotelRoom, true);
  assert.equal(sceneLayout(room.id, "?hotel=legacy").hotelRoom, true);
  for (const worldPoint of [room.spawn, ...room.entities])
    assert.ok(
      distance(worldPoint, layerUnproject(layerProject(worldPoint))) < 1e-8,
    );
});

test("train vestibule uses the same invertible layered projection under legacy station fallback", () => {
  const room = worldById.get(trainRoomId)!;
  assert.ok(room);
  assert.equal(worldSurface(room.id), undefined);
  assert.equal(sceneLayout(room.id, "").trainRoom, true);
  assert.equal(sceneLayout(room.id, "?station=legacy").trainRoom, true);
  for (const p of [room.spawn, ...room.entities])
    assert.ok(distance(p, layerUnproject(layerProject(p))) < 1e-8);
});

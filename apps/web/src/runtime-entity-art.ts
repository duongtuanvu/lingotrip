import { attachMarketActorContact } from "./market-actor-contact.ts";
import { marketContactLight, marketPropContact } from "./market-lighting.ts";
import type { MarketCastArt } from "./market-cast.ts";
import type Phaser from "phaser";
import type { RuntimeEntity } from "../../../packages/core/runtime-entities.ts";
import type { Point } from "../../../packages/core/world.ts";
import { paintedShadow } from "./art-direction.ts";
import { advanceWalk, idleWalk } from "./chibi-walk.ts";
import {
  marketGreetingAtlas,
  marketNpcWalkAtlas,
  marketPackingAtlas,
} from "./npc-walk-art.ts";
import { applyClay, type sceneFrames } from "./scene-sprites.ts";
import { spriteBodyOpaque, type WorldHit } from "./world-hit.ts";

/** One projection-agnostic Phaser view. Called on changes, not every frame. */
export function renderRuntimeEntity(
  scene: Phaser.Scene,
  row: RuntimeEntity,
  p: Point,
  projectionScale: number | undefined,
  frames: ReturnType<typeof sceneFrames>,
  reducedMotion: boolean,
  walkArt = false,
  cast?: MarketCastArt,
  marketLight = false,
  groundActor = false,
) {
  const npc = row.kind === "npc";
  const walk =
    walkArt && npc ? scene.textures.get(marketNpcWalkAtlas.key) : undefined;
  const greeting =
    walkArt && npc ? scene.textures.get(marketGreetingAtlas.key) : undefined;
  let pose = idleWalk,
    point = { x: row.x, y: row.y },
    screen = p;
  let frameName = "idle";
  const sprite = scene.add.image(p.x, p.y, row.asset).setDepth(p.y);
  applyClay(sprite, row.asset, frames, npc ? 0.91 : 0.86);
  if (cast && scene.textures.exists(cast.key))
    sprite
      .setTexture(cast.key)
      .setOrigin(0.5, cast.foot)
      .setScale(cast.height / sprite.frame.realHeight);
  if (projectionScale !== undefined)
    sprite.setScale(
      ((npc ? 84 : 43) * projectionScale) / sprite.frame.realHeight,
    );
  const feet =
    groundActor && npc && (walkArt || cast)
      ? attachMarketActorContact(scene, sprite)
      : undefined;
  feet?.update();
  const contact = () =>
    marketLight
      ? npc
        ? feet
          ? { ...marketContactLight.npc, width: 25, height: 8 }
          : marketContactLight.npc
        : marketPropContact(sprite.displayWidth)
      : {
          dx: 2,
          dy: 1,
          width: Math.max(16, sprite.displayWidth * 0.9),
          height: 9,
        };
  const initial = contact();
  const shadow = paintedShadow(
    scene,
    p.x + initial.dx,
    p.y + initial.dy,
    initial.width,
    initial.height,
    -12,
    marketLight ? "market" : "legacy",
  );
  const top = p.y - sprite.displayHeight - 6;
  const badge = row.interactive
    ? scene.add
        .circle(p.x, top, npc ? 9 : 6, npc ? 0xffcf78 : 0x5eead4)
        .setStrokeStyle(2, 0xf8f5ee)
        .setDepth(3000)
    : undefined;
  const symbol =
    row.interactive && npc
      ? scene.add
          .text(p.x, top, row.emotion === "happy" ? "+" : "…", {
            fontFamily: "system-ui, sans-serif",
            fontSize: "13px",
            fontStyle: "bold",
            color: "#1c2a36",
          })
          .setOrigin(0.5)
          .setDepth(3001)
      : undefined;
  const bounds = sprite.getBounds();
  const hit: WorldHit | undefined = row.interactive
    ? {
        id: row.id,
        depth: p.y,
        opaqueAt: (at) => spriteBodyOpaque(sprite, at),
        badge: { x: p.x, y: top },
        body: {
          x: bounds.x,
          y: bounds.y,
          width: bounds.width,
          height: bounds.height,
        },
      }
    : undefined;
  const appear = reducedMotion
    ? undefined
    : scene.tweens.add({
        targets: [sprite, shadow, badge, symbol].filter(Boolean),
        alpha: { from: 0.65, to: 1 },
        duration: 180,
      });
  return {
    hit,
    visualKey: sprite.texture.key,
    walkingFrame: () => frameName,
    update(
      next: RuntimeEntity,
      at: Point,
      scale: number | undefined,
      moving = false,
      quiet = false,
      gesture?: number,
      packing?: number,
    ) {
      if (walk) {
        pose = advanceWalk(
          pose,
          { x: at.x - screen.x, y: at.y - screen.y },
          moving ? Math.hypot(next.x - point.x, next.y - point.y) : 0,
          quiet,
        );
        point = { x: next.x, y: next.y };
        screen = at;
        const shouldWalk = pose.frame !== undefined;
        const name = `${Number(pose.back)}:${pose.frame}`;
        const gestureKey = String(gesture);
        if (gesture !== undefined && greeting?.has(gestureKey)) {
          const id = "greet:" + gestureKey;
          if (frameName !== id)
            sprite
              .setTexture(greeting.key, gestureKey)
              .setOrigin(0.5, 0.98)
              .setScale(78 / sprite.frame.realHeight);
          sprite.setFlipX(false);
          frameName = id;
        } else if (packing !== undefined) {
          const id = "pack:" + packing;
          if (frameName !== id)
            sprite
              .setTexture(marketPackingAtlas.key, String(packing))
              .setOrigin(0.5, 0.989)
              .setScale(78 / sprite.frame.realHeight);
          sprite.setFlipX(false);
          frameName = id;
        } else if (shouldWalk && walk.has(name)) {
          if (frameName !== name)
            sprite
              .setTexture(walk.key, name)
              .setOrigin(0.5, 0.961)
              .setScale(78 / sprite.frame.realHeight);
          // The atlas front row faces left; the rear row faces right.
          sprite.setFlipX(pose.back ? pose.left : !pose.left);
          frameName = name;
        } else if (frameName !== "idle") {
          applyClay(sprite, next.asset, frames, 0.91);
          sprite.setFlipX(false);
          frameName = "idle";
        }
      }
      sprite.setPosition(at.x, at.y).setDepth(at.y);
      if (scale !== undefined)
        sprite.setScale(((npc ? 84 : 43) * scale) / sprite.frame.realHeight);
      feet?.update();
      if (marketLight) {
        const ground = contact();
        shadow
          ?.setPosition(at.x + ground.dx, at.y + ground.dy)
          .setDisplaySize(ground.width, ground.height);
      } else {
        shadow
          ?.setPosition(at.x + 2, at.y + 1)
          .setDisplaySize(Math.max(16, sprite.displayWidth * 0.9), 9);
      }
      const y = at.y - sprite.displayHeight - 6;
      badge?.setPosition(at.x, y);
      symbol
        ?.setPosition(at.x, y)
        .setText(next.emotion === "happy" ? "+" : "…");
      if (hit) {
        const box = sprite.getBounds();
        hit.depth = at.y;
        hit.badge.x = at.x;
        hit.badge.y = y;
        hit.body = { x: box.x, y: box.y, width: box.width, height: box.height };
      }
    },
    destroy: () => {
      appear?.stop();
      symbol?.destroy();
      badge?.destroy();
      shadow?.destroy();
      feet?.destroy();
      sprite.destroy();
    },
  };
}

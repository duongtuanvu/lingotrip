import type Phaser from "phaser";
import type { RuntimeEntity } from "../../../packages/core/runtime-entities.ts";
import type { Point } from "../../../packages/core/world.ts";
import { paintedShadow } from "./art-direction.ts";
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
) {
  const npc = row.kind === "npc";
  const sprite = scene.add.image(p.x, p.y, row.asset).setDepth(p.y);
  applyClay(sprite, row.asset, frames, npc ? 0.91 : 0.86);
  if (projectionScale !== undefined)
    sprite.setScale(
      ((npc ? 84 : 43) * projectionScale) / sprite.frame.realHeight,
    );
  const shadow = paintedShadow(
    scene,
    p.x + 2,
    p.y + 1,
    Math.max(16, sprite.displayWidth * 0.9),
    9,
    -12,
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
    update(next: RuntimeEntity, at: Point, scale: number | undefined) {
      sprite.setPosition(at.x, at.y).setDepth(at.y);
      if (scale !== undefined)
        sprite.setScale(((npc ? 84 : 43) * scale) / sprite.frame.realHeight);
      shadow
        ?.setPosition(at.x + 2, at.y + 1)
        .setDisplaySize(Math.max(16, sprite.displayWidth * 0.9), 9);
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
      sprite.destroy();
    },
  };
}

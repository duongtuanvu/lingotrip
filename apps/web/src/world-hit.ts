import type Phaser from "phaser";
import type { Point } from "../../../packages/core/world.ts";

export type WorldHit = {
  id: string;
  badge: Point;
  body: { x: number; y: number; width: number; height: number };
  depth?: number;
  blocksOnly?: boolean;
  opaqueAt?: (point: Point) => boolean;
};

export function worldHit(
  at: Point,
  targets: readonly WorldHit[],
  zoom: number,
  touch: boolean,
  layered = false,
) {
  const radius = Math.max(9, (touch ? 18 : 11) / Math.max(zoom, 0.1));
  let badge: { id: string; distance: number } | undefined;
  let body:
    | { id: string; distance: number; depth: number; blocked: boolean }
    | undefined;
  for (const target of targets) {
    const d = Math.hypot(at.x - target.badge.x, at.y - target.badge.y);
    if (!target.blocksOnly && d <= radius && (!badge || d < badge.distance))
      badge = { id: target.id, distance: d };
    const box = target.body;
    // Ignore transparent padding on the edges of sprites, but retain full height.
    const left = layered ? box.x : box.x + box.width * 0.12;
    const right = layered ? box.x + box.width : box.x + box.width * 0.88;
    if (
      at.x < left ||
      at.x > right ||
      at.y < box.y ||
      at.y > box.y + box.height
    )
      continue;
    const middle = box.x + box.width / 2;
    const centre = box.y + box.height * 0.62;
    const score = Math.hypot(at.x - middle, at.y - centre);
    const depth = target.depth ?? Number.NEGATIVE_INFINITY;
    if (layered && target.opaqueAt && !target.opaqueAt(at)) continue;
    if (!body || (layered ? depth >= body.depth : score < body.distance))
      body = {
        id: target.id,
        distance: score,
        depth,
        blocked: !!target.blocksOnly,
      };
  }
  // A generous touch halo is fallback only: it must not steal a hit on
  // visible art belonging to a different entity in the layered renderer.
  if (layered && body && (!badge || badge.distance > 9))
    return body.blocked ? undefined : body.id;
  return badge?.id ?? (body?.blocked ? undefined : body?.id);
}

export function spriteBodyOpaque(sprite: Phaser.GameObjects.Image, at: Point) {
  const bounds = sprite.getBounds();
  if (bounds.width <= 0 || bounds.height <= 0) return false;
  const frame = sprite.frame;
  const sx = Math.floor(((at.x - bounds.x) / bounds.width) * frame.realWidth);
  const sy = Math.floor(((at.y - bounds.y) / bounds.height) * frame.realHeight);
  const x = sprite.flipX ? frame.realWidth - 1 - sx : sx;
  const y = sprite.flipY ? frame.realHeight - 1 - sy : sy;
  const alpha = sprite.scene.textures.getPixelAlpha(
    x,
    y,
    sprite.texture.key,
    frame.name,
  );
  return alpha !== null && alpha >= 36;
}

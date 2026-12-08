import type { Point } from "../../../packages/core/world.ts";

export type WorldHit = {
  id: string;
  badge: Point;
  body: { x: number; y: number; width: number; height: number };
};

export function worldHit(
  at: Point,
  targets: readonly WorldHit[],
  zoom: number,
  touch: boolean,
) {
  const radius = Math.max(9, (touch ? 18 : 11) / Math.max(zoom, 0.1));
  let badge: { id: string; distance: number } | undefined;
  let body: { id: string; distance: number } | undefined;
  for (const target of targets) {
    const d = Math.hypot(at.x - target.badge.x, at.y - target.badge.y);
    if (d <= radius && (!badge || d < badge.distance))
      badge = { id: target.id, distance: d };
    const box = target.body;
    // Ignore transparent padding on the edges of sprites, but retain full height.
    const left = box.x + box.width * 0.12;
    const right = box.x + box.width * 0.88;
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
    if (!body || score < body.distance)
      body = { id: target.id, distance: score };
  }
  return (badge ?? body)?.id;
}

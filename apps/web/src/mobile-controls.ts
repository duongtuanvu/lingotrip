import type { Point } from "../../../packages/core/world.ts";

/** Movement starts outside a small neutral area to absorb resting thumb jitter. */
export function stickVector(x: number, y: number, radius: number): Point {
  const d = Math.hypot(x, y);
  if (!Number.isFinite(d) || !Number.isFinite(radius) || radius <= 0)
    return { x: 0, y: 0 };
  const neutral = Math.min(5, radius * 0.22);
  if (d <= neutral) return { x: 0, y: 0 };
  const power = Math.min(1, (d - neutral) / (radius - neutral));
  return { x: (x / d) * power, y: (y / d) * power };
}

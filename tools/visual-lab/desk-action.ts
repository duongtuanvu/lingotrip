import type { Point } from "../../packages/core/world.ts";

/** Authored workstation composition, in model metres / Lab world units. */
export function deskComposition(origin: Point) {
  const feet = { x: origin.x, y: origin.y - 0.79 };
  return {
    feet,
    laptop: { x: feet.x, y: feet.y + 0.601 },
    mountM: 1.118,
    torsoHeight: 2.71 * 32 * Math.SQRT2,
  };
}

export const deskPoseDurations = [360, 180, 120, 145, 145, 220, 230] as const;
export const deskStillPose = 3;
export const deskActionLength = deskPoseDurations.reduce(
  (sum, value) => sum + value,
  0,
);

export function deskPose(elapsedMs: number, reduced: boolean): number | null {
  if (reduced) return deskStillPose;
  let remaining = Math.max(0, elapsedMs);
  for (const [pose, duration] of deskPoseDurations.entries()) {
    if (remaining < duration) return pose;
    remaining -= duration;
  }
  return null;
}

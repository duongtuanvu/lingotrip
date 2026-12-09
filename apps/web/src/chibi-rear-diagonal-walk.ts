import type { Point } from "../../../packages/core/world.ts";
import { chibiFrontDiagonalAtlas } from "./chibi-diagonal-walk.ts";
import { chibiSideFrames } from "./chibi-side-walk.ts";
import type { WalkPose } from "./chibi-walk.ts";

export const chibiRearDiagonalAtlas = {
  ...chibiFrontDiagonalAtlas,
  key: "chibi-female-rear-diagonal-v1",
  url: "/art/chibi/female-rear-diagonal-v1.webp",
} as const;

export const chibiRearDiagonalAtlases = {
  "traveler-female": chibiRearDiagonalAtlas,
  "traveler-male": {
    ...chibiRearDiagonalAtlas,
    key: "chibi-male-rear-diagonal-v1",
    url: "/art/chibi/male-rear-diagonal-v1.webp",
  },
} as const;

export function rearDiagonalAtlasFor(avatar: string) {
  return Object.hasOwn(chibiRearDiagonalAtlases, avatar)
    ? chibiRearDiagonalAtlases[avatar as keyof typeof chibiRearDiagonalAtlases]
    : undefined;
}

export const chibiRearDiagonalFrames = chibiSideFrames.map((frame, i) => ({
  ...frame,
  name: "rear-diag:" + i,
}));

/** Negative projected Y means away from the camera. */
export function rearDiagonalFrame(
  avatar: string,
  pose: WalkPose,
  delta: Point,
) {
  const x = Math.abs(delta.x);
  const away = -delta.y;
  if (
    !rearDiagonalAtlasFor(avatar) ||
    pose.frame === undefined ||
    x <= 0.25 ||
    away < x * 0.38 ||
    away > x * 1.4
  )
    return undefined;
  return chibiRearDiagonalFrames[Math.floor(pose.travel / 0.21)]?.name;
}

import type { Point } from "../../../packages/core/world.ts";
import { chibiSideFrames } from "./chibi-side-walk.ts";
import type { WalkPose } from "./chibi-walk.ts";

export const chibiFrontDiagonalAtlas = {
  key: "chibi-female-front-diagonal-v1",
  url: "/art/chibi/female-front-diagonal-v1.webp",
  width: 384,
  height: 352,
  footOrigin: 0.977,
} as const;

export const chibiFrontDiagonalAtlases = {
  "traveler-female": chibiFrontDiagonalAtlas,
  "traveler-male": {
    ...chibiFrontDiagonalAtlas,
    key: "chibi-male-front-diagonal-v1",
    url: "/art/chibi/male-front-diagonal-v1.webp",
  },
} as const;

export function frontDiagonalAtlasFor(avatar: string) {
  return Object.hasOwn(chibiFrontDiagonalAtlases, avatar)
    ? chibiFrontDiagonalAtlases[
        avatar as keyof typeof chibiFrontDiagonalAtlases
      ]
    : undefined;
}

export const chibiFrontDiagonalFrames = chibiSideFrames.map((frame, i) => ({
  ...frame,
  name: "front-diag:" + i,
}));

/** Positive projected Y means toward the camera. Keep the raw facing for all other sectors. */
export function frontDiagonalFrame(
  avatar: string,
  pose: WalkPose,
  delta: Point,
) {
  const x = Math.abs(delta.x);
  if (
    !frontDiagonalAtlasFor(avatar) ||
    pose.frame === undefined ||
    x <= 0.25 ||
    delta.y < x * 0.38 ||
    delta.y > x * 1.4
  )
    return undefined;
  return chibiFrontDiagonalFrames[Math.floor(pose.travel / 0.21)]?.name;
}

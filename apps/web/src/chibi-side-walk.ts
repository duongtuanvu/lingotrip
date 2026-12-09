import {
  canStand,
  distance,
  type Point,
  type World,
} from "../../../packages/core/world.ts";
import type { WalkPose } from "./chibi-walk.ts";

export const chibiSideAtlas = {
  key: "chibi-female-side-v1",
  url: "/art/chibi/female-side-walk-v1.webp",
  width: 384,
  height: 352,
  footOrigin: 0.977,
} as const;

export const chibiSideAtlases = {
  "traveler-female": chibiSideAtlas,
  "traveler-male": {
    ...chibiSideAtlas,
    key: "chibi-male-side-v1",
    url: "/art/chibi/male-side-walk-v1.webp",
  },
} as const;

export function sideAtlasFor(avatar: string) {
  return Object.hasOwn(chibiSideAtlases, avatar)
    ? chibiSideAtlases[avatar as keyof typeof chibiSideAtlases]
    : undefined;
}

export const chibiSideFrames = Array.from({ length: 8 }, (_, index) => ({
  name: "side:" + index,
  x: (index % 4) * 96,
  y: Math.floor(index / 4) * 176,
  width: 96,
  height: 176,
}));

export function sideWalkPilot(search: string) {
  return new URLSearchParams(search).get("walkLab") === "side";
}

/** Preserve the existing front/rear frame choice on diagonal and vertical steps. */
export function sideWalkFrame(avatar: string, pose: WalkPose, delta: Point) {
  if (
    !sideAtlasFor(avatar) ||
    pose.frame === undefined ||
    Math.abs(delta.x) <= 0.25 ||
    Math.abs(delta.y) > Math.abs(delta.x) * 0.34
  )
    return undefined;
  // Two side poses per original pose interval, driven by traveled distance.
  return chibiSideFrames[Math.floor(pose.travel / 0.21)]?.name;
}

/** Only direct across open ground; retain the standard routed path otherwise. */
export function clearSidePilotSegment(world: World, from: Point, to: Point) {
  const length = distance(from, to);
  if (length > 8 || length < 0.06 || !Number.isFinite(length)) return false;
  const samples = Math.ceil(length / 0.1);
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    if (
      !canStand(world, {
        x: from.x + (to.x - from.x) * t,
        y: from.y + (to.y - from.y) * t,
      })
    )
      return false;
  }
  return true;
}

/**
 * Approximate marked sole pixels from the packed alpha art, not a claim that
 * the source sprites have accurate physical contact. Workbench coordinates
 * are normalized to the 87 px player height at camera zoom 1.
 */
const sideContact = {
  "traveler-female": {
    x: [68, 59, 55, 38, 70, 58, 54, 39],
    support: [0, 0, 0, 0, 1, 1, 1, 1],
  },
  "traveler-male": {
    x: [71, 63, 44, 62, 73, 65, 41, 64],
    support: [0, 0, 0, 1, 1, 1, 1, 0],
  },
} as const;

export function sideSoleMarker(avatar: string, frame: string, left: boolean) {
  if (!/^side:[0-7]$/.test(frame) || !Object.hasOwn(sideContact, avatar))
    return undefined;
  const i = Number(frame.slice(5));
  const row = sideContact[avatar as keyof typeof sideContact];
  const artScale = 87 / chibiSideFrames[0].height;
  return {
    frame: i,
    support: row.support[i],
    dx: (row.x[i] - chibiSideFrames[0].width / 2) * artScale * (left ? -1 : 1),
  };
}

export function traceSideFeet(search: string) {
  return new URLSearchParams(search).get("traceFeet") === "1";
}

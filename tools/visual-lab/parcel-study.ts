import {
  distance,
  move,
  type Point,
  type World,
} from "../../packages/core/world.ts";
import type { Prop } from "./rooms.ts";
import metadata from "./authoring/parcel/parcel-act-metadata.json" with { type: "json" };

export const parcelStudyOrigin = { x: 4.7, y: 4.15 };
export const parcelApproach = { x: 4.7, y: 3.55 };
export const parcelArtHeight = 2.71 * 32 * Math.SQRT2;
export const parcelHeightProjection = 32 * Math.SQRT2 * Math.cos(Math.PI / 6);
export const parcelFrames = metadata.frames;
export const parcelStudyCollision: Prop = {
  id: "workplace-parcel-study",
  label: "Kiện hàng mẫu",
  footprint: { left: 4.51, right: 4.89, top: 4.477, bottom: 4.763 },
  height: 0.29 * parcelHeightProjection,
  approach: parcelStudyOrigin,
  assetId: "study-small-kraft-parcel",
};

const start: Point = parcelStudyOrigin;
const advance = [0, 0, 0, 0, 0, 0, 0, 0.055, 0.13, 0.21, 0.38];
export const parcelModes = {
  pickup: [0, 1, 2, 3, 4, 5, 6],
  carry: [6, 7, 8, 9, 10],
  lowerAtOrigin: [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
} as const;

export function parcelRoot(frame: number, origin: Point = start): Point {
  return { x: origin.x, y: origin.y + advance[frame] };
}

export function parcelPose(mode: keyof typeof parcelModes, ms: number) {
  let elapsed = Math.max(ms, 0);
  for (const index of parcelModes[mode]) {
    if (elapsed < parcelFrames[index].durationMs) return index;
    elapsed -= parcelFrames[index].durationMs;
  }
}

export function parcelPathAllows(
  world: World,
  from: Point,
  frames: readonly number[],
) {
  let current = from;
  for (const frame of frames) {
    const goal = parcelRoot(frame);
    const got = move(world, current, {
      x: goal.x - current.x,
      y: goal.y - current.y,
    });
    if (distance(got, goal) > 0.001) return false;
    current = got;
  }
  return true;
}

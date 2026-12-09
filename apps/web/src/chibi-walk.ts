import type { Point } from "../../../packages/core/world.ts";

export const chibiWalkAtlas = {
  key: "chibi-walk-v1",
  url: "/art/chibi/travelers-walk-v1.webp",
  width: 627,
  height: 627,
} as const;

const rowStarts = [0, 156, 313, 470, 627] as const;
const centers = [87, 237, 386, 536] as const;
const poses = centers.length;
const distancePerPose = 0.42;

export const chibiWalkFrames = rowStarts.slice(0, -1).flatMap((y, row) =>
  centers.map((center, column) => ({
    name: `${row}:${column}`,
    x: center - 46,
    y,
    width: 92,
    height: rowStarts[row + 1] - y,
  })),
);

export const chibiWalkRow = (avatar: string, back: boolean) =>
  avatar === "traveler-male"
    ? Number(back)
    : avatar === "traveler-female"
      ? 2 + Number(back)
      : undefined;

export type WalkPose = Readonly<{
  back: boolean;
  left: boolean;
  travel: number;
  frame?: number;
}>;
export const idleWalk: WalkPose = { back: false, left: false, travel: 0 };

export function advanceWalk(
  last: WalkPose,
  screenDelta: Point,
  displacement: number,
  reduceMotion: boolean,
  centerVertical = false,
): WalkPose {
  if (displacement <= 0.0001)
    return { back: last.back, left: last.left, travel: 0 };
  const back = Math.abs(screenDelta.y) > 0.16 ? screenDelta.y < 0 : last.back;
  // Straight rows already face the camera axis. Do not inherit a sideways mirror there.
  const vertical =
    centerVertical &&
    Math.abs(screenDelta.y) > Math.max(0.16, Math.abs(screenDelta.x) * 1.4);
  const left = vertical
    ? false
    : Math.abs(screenDelta.x) > 0.25
      ? screenDelta.x < 0
      : last.left;
  if (reduceMotion) return { back, left, travel: 0 };
  const travel = (last.travel + displacement) % (poses * distancePerPose);
  return { back, left, travel, frame: Math.floor(travel / distancePerPose) };
}

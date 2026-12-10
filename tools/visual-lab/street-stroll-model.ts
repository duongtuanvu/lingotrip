import {
  canStand,
  distance,
  move,
  type Point,
  type World,
} from "../../packages/core/world.ts";
import { createDistanceClock, type DistanceClock } from "./distance-clock.ts";

export const streetStrollLane = {
  west: { x: 5.36, y: 2.87 },
  east: { x: 7.1, y: 2.87 },
} as const;
export const streetStrollFrameHeight = 304 / 2.478788;
export const streetStrollDirections = ["se", "nw"] as const;
export const streetStrollAsset = (d: (typeof streetStrollDirections)[number]) =>
  `lab-street-pedestrian-${d}`;
const idleFrame = 6;
const pauseMs = 980;
const walkingTilesPerMs = 0.00125;
const avoidDistance = 0.57;
const clock = createDistanceClock({
  strideWorldUnits: 0.8,
  frameCount: 6,
  maxContinuousStep: 0.1,
});
export type StreetStroll = {
  at: Point;
  heading: (typeof streetStrollDirections)[number];
  phase: DistanceClock;
  delay: number;
  frame: number;
};

export function createStreetStroll(world: World): StreetStroll | undefined {
  const { west, east } = streetStrollLane;
  // Author-edited geometry can invalidate the lane. Fail closed instead of
  // switching direction unexpectedly or intersecting a shop prop.
  for (let i = 0; i <= 128; i++) {
    if (
      !canStand(world, { x: west.x + ((east.x - west.x) * i) / 128, y: west.y })
    )
      return;
  }
  return {
    at: { ...west },
    heading: "se",
    phase: clock.reset(),
    delay: pauseMs,
    frame: idleFrame,
  };
}

export function advanceStreetStroll(
  previous: StreetStroll,
  world: World,
  player: Point,
  dt: number,
  motion: boolean,
): StreetStroll {
  if (!motion || distance(player, previous.at) < avoidDistance)
    return previous.frame === idleFrame
      ? previous
      : { ...previous, frame: idleFrame };
  const step = Math.max(0, Math.min(65, dt));
  if (!step) return previous;
  if (previous.delay > 0)
    return { ...previous, delay: Math.max(0, previous.delay - step) };
  const destination =
    previous.heading === "se" ? streetStrollLane.east : streetStrollLane.west;
  const remaining = destination.x - previous.at.x;
  const sign = Math.sign(remaining);
  const dx = sign * Math.min(Math.abs(remaining), step * walkingTilesPerMs);
  const next = move(world, previous.at, { x: dx, y: 0 });
  if (distance(next, destination) < 1e-6)
    return {
      at: next,
      heading: previous.heading === "se" ? "nw" : "se",
      phase: clock.reset(),
      delay: pauseMs,
      frame: idleFrame,
    };
  if (
    distance(player, next) < avoidDistance ||
    distance(next, previous.at) < 1e-6
  )
    return previous.frame === idleFrame
      ? previous
      : { ...previous, frame: idleFrame };
  const phase = clock.advance(previous.phase, previous.at, next);
  return { ...previous, at: next, phase, frame: phase.frame };
}

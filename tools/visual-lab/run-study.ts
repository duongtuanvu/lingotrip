import {
  canStand,
  distance,
  move,
  type Point,
  type World,
} from "../../packages/core/world.ts";
import run from "./authoring/run/run-sw-metadata.json" with { type: "json" };

export const laneStart = { x: 7.55, y: 2.3 };
export const laneLength = run.cycleAdvanceM * 2;
export const laneEnd = { x: laneStart.x, y: laneStart.y + laneLength };
export const runHeight = 2.71 * 32 * Math.SQRT2;
export const walkStudyStride = 0.8;
export const studyMetersPerSecond = {
  walk: 1.25,
  run: run.cycleAdvanceM / 0.572,
};

export function laneClear(world: World): boolean {
  if (!canStand(world, laneStart)) return false;
  const reached = move(world, laneStart, { x: 0, y: laneLength });
  return distance(reached, laneEnd) < 0.001;
}

export function sampleRun(travel: number) {
  const halfOpenCycle = Math.max(travel, 0) % run.cycleAdvanceM;
  let sample = run.frames[0];
  for (const frame of run.frames) {
    if (frame.rootTravelM > halfOpenCycle) break;
    sample = frame;
  }
  // Stance cells contain the foot-to-root offset for their authored sample.
  // Hold the planted sprite at that sample's root while the physics/camera
  // continues smoothly. During flight the sprite can follow the live root.
  return {
    index: sample.index,
    visualBacktrack: sample.contactCount
      ? halfOpenCycle - sample.rootTravelM
      : 0,
    airborne: !sample.contactCount,
  };
}

export function runFloorContact(index: number) {
  const marker = run.frames[index].contacts.find((contact) => contact.zeroLift);
  return marker
    ? { x: marker.side * 0.119, y: -marker.contactRelativeYM }
    : { x: 0, y: 0 };
}

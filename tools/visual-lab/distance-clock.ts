/** Authoring preview clock. Its stride uses the same world units as navigation. */
export type Point = Readonly<{ x: number; y: number }>;
export type DistanceClock = Readonly<{
  distanceInCycle: number;
  frame: number;
}>;
export type WalkClockOptions = Readonly<{
  strideWorldUnits: number;
  frameCount: number;
  maxContinuousStep: number;
}>;

export function createDistanceClock(options: WalkClockOptions) {
  const { strideWorldUnits, frameCount, maxContinuousStep } = options;
  if (
    !Number.isFinite(strideWorldUnits) ||
    strideWorldUnits <= 0 ||
    !Number.isSafeInteger(frameCount) ||
    frameCount < 2 ||
    frameCount > 60 ||
    !Number.isFinite(maxContinuousStep) ||
    maxContinuousStep <= 0 ||
    maxContinuousStep > strideWorldUnits
  )
    throw new RangeError("Invalid walk clock options");
  const reset = (): DistanceClock => ({ distanceInCycle: 0, frame: 0 });
  return {
    reset,
    advance(previous: DistanceClock, from: Point, to: Point): DistanceClock {
      const moved = Math.hypot(to.x - from.x, to.y - from.y);
      if (!Number.isFinite(moved) || moved > maxContinuousStep) return reset();
      // This is collision-resolved motion. Idle and wall bumps do not advance.
      if (moved < 1e-7) return previous;
      const sum = previous.distanceInCycle + moved;
      const rest = sum % strideWorldUnits;
      const distanceInCycle = strideWorldUnits - rest < 1e-9 ? 0 : rest;
      return {
        distanceInCycle,
        frame: Math.min(
          frameCount - 1,
          Math.floor((distanceInCycle * frameCount) / strideWorldUnits + 1e-9),
        ),
      };
    },
  };
}

export type WalkDirection = "ne" | "nw" | "se" | "sw";

/** Map the dominant real world axis through the Lab's (x-y, x+y) projection. */
export function walkDirection(from: Point, to: Point): WalkDirection {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? "se" : "nw";
  return dy >= 0 ? "sw" : "ne";
}

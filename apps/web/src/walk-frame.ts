import {
  distance,
  move,
  type Point,
  type World,
} from "../../../packages/core/world.ts";

const maxFrameMs = 200;
const maxSliceMs = 40;
const suspendedGapMs = 1000;
const walkingSpeed = 0.0052;

// Phaser smooths its animation delta, so at a very low frame rate that value
// is not elapsed time. Anchor movement to visible frames; do not bank time
// across a suspended tab, dialog, scene restart, or a long main-thread stall.
export class ForegroundWalkClock {
  private previous?: number;

  reset() {
    this.previous = undefined;
  }

  tick(timestamp: number, active: boolean) {
    if (!active || !Number.isFinite(timestamp)) {
      this.reset();
      return 0;
    }
    const elapsed = this.previous === undefined ? 0 : timestamp - this.previous;
    this.previous = timestamp;
    return elapsed > 0 && elapsed < suspendedGapMs
      ? Math.min(elapsed, maxFrameMs)
      : 0;
  }
}

export function advanceWorldWalk(
  world: World,
  from: Point,
  elapsedMs: number,
  running: boolean,
  input: { direction: Point } | { path: Point[] },
): Point {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return from;
  let position = from;
  const budget = Math.min(elapsedMs, maxFrameMs);
  // No slice is longer than the old movement frame. Core move() also tests
  // collision in spatial pieces <= 0.16 tile (including axis sliding).
  for (let remaining = budget; remaining > 0; remaining -= maxSliceMs) {
    const step =
      walkingSpeed * Math.min(remaining, maxSliceMs) * (running ? 1.65 : 1);
    if ("direction" in input) {
      const d = input.direction;
      const length = Math.max(1, Math.hypot(d.x, d.y));
      position = move(world, position, {
        x: (d.x * step) / length,
        y: (d.y * step) / length,
      });
    } else {
      const next = input.path[0];
      if (!next) break;
      const start = position;
      const length = distance(next, start);
      const close = length <= Math.max(0.007, step);
      const fraction = close ? 1 : step / length;
      position = move(world, start, {
        x: (next.x - start.x) * fraction,
        y: (next.y - start.y) * fraction,
      });
      if (close || (distance(start, position) < 0.0001 && length > 0.01))
        input.path.shift();
    }
  }
  return position;
}

import type { Point } from "../../packages/core/world.ts";

export type CameraCenter = Point & { zoom: number };
export type CameraBounds = Readonly<{
  left: number;
  right: number;
  top: number;
  bottom: number;
}>;

export function fitWithinScene(
  desired: Point,
  bounds: CameraBounds,
  viewport: { width: number; height: number },
  zoom: number,
): CameraCenter {
  function axis(target: number, lo: number, hi: number, visible: number) {
    const half = visible / (zoom * 2);
    return hi - lo <= 2 * half
      ? (lo + hi) / 2
      : Math.min(hi - half, Math.max(lo + half, target));
  }
  return {
    x: axis(desired.x, bounds.left, bounds.right, viewport.width),
    y: axis(desired.y, bounds.top, bounds.bottom, viewport.height),
    zoom,
  };
}

export function followCenter(
  current: Point,
  desired: CameraCenter,
  dt: number,
  noMotion: boolean,
): CameraCenter {
  if (
    noMotion ||
    Math.hypot(current.x - desired.x, current.y - desired.y) < 0.25
  )
    return desired;
  const a = -Math.expm1(-0.011 * Math.max(0, Math.min(65, dt)));
  return {
    x: current.x + a * (desired.x - current.x),
    y: current.y + a * (desired.y - current.y),
    zoom: desired.zoom,
  };
}

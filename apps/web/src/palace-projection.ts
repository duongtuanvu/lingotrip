import type { Point, World } from "../../../packages/core/world.ts";

// The courtyard image and every point on its paving share this coordinate space.
export const palaceFrame = { width: 800, height: 450, center: 400 };
const far = 320;
const depth = 115;
const farWidth = 400;
const widening = 330;
const perspective = 0.52;

type Size = Pick<World, "width" | "height">;

export function palaceProject(point: Point, world: Size): Point {
  const z = point.y / world.height;
  const t = (z * (1 - perspective)) / (1 - z * perspective);
  return {
    x:
      palaceFrame.center +
      (point.x / world.width - 0.5) * (farWidth + widening * t),
    y: far + depth * t,
  };
}

export function palaceUnproject(point: Point, world: Size): Point {
  const t = (point.y - far) / depth;
  const z = t / (1 - perspective + perspective * t);
  return {
    x:
      ((point.x - palaceFrame.center) / (farWidth + widening * t) + 0.5) *
      world.width,
    y: z * world.height,
  };
}

export function palaceScale(screenY: number) {
  return 0.52 + Math.max(0, Math.min(1, (screenY - far) / depth)) * 0.6;
}

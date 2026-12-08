import type { Point, World } from "../../../packages/core/world.ts";
import { palaceArt } from "./chibi-art.ts";

type Surface = {
  width: number;
  height: number;
  center: number;
  far: number;
  near: number;
  farWidth: number;
  nearWidth: number;
  url: string;
};

const layouts = {
  // width (at 450 high), aisle center, far/near contact y, far/near width.
  courtyard: [907, 455, 329, 432, 470, 820],
  station: [907, 460, 324, 432, 470, 820],
  "pek-arrivals": [1213, 606, 348, 434, 750, 1070],
  dongzhimen: [1213, 487, 334, 434, 400, 820],
  dongcheng: [1213, 608, 341, 434, 575, 1080],
  hutong: [1213, 611, 373, 434, 545, 950],
  hotel: [1213, 622, 329, 434, 480, 860],
  restaurant: [1213, 647, 377, 434, 340, 550],
  market: [1213, 646, 329, 434, 340, 790],
  convenience: [1213, 612, 343, 434, 610, 1010],
  beihai: [907, 453, 338, 434, 520, 830],
  "london-tube": [1000, 500, 329, 433, 575, 900],
  "london-cafe": [1000, 500, 326, 434, 580, 895],
  palace: [800, 400, 320, 435, 400, 730],
} as const;

export function worldSurface(id: string): Surface | undefined {
  if (!Object.hasOwn(layouts, id)) return;
  const [width, center, far, near, farWidth, nearWidth] =
    layouts[id as keyof typeof layouts];
  return {
    width,
    height: 450,
    center,
    far,
    near,
    farWidth,
    nearWidth,
    url:
      id === "palace"
        ? palaceArt
        : "/art/chibi/world/" +
          id +
          (id.startsWith("london-") ? ".svg" : ".webp"),
  };
}

const perspective = 0.52;
type Size = Pick<World, "width" | "height">;

export function surfaceProject(
  point: Point,
  world: Size,
  surface: Surface,
): Point {
  const z = point.y / world.height;
  const t = (z * (1 - perspective)) / (1 - z * perspective);
  return {
    x:
      surface.center +
      (point.x / world.width - 0.5) *
        (surface.farWidth + (surface.nearWidth - surface.farWidth) * t),
    y: surface.far + (surface.near - surface.far) * t,
  };
}

export function surfaceUnproject(
  point: Point,
  world: Size,
  surface: Surface,
): Point | undefined {
  if (point.y < surface.far || point.y > surface.height) return;
  const t = Math.min(1, (point.y - surface.far) / (surface.near - surface.far));
  const z = t / (1 - perspective + perspective * t);
  const span = surface.farWidth + (surface.nearWidth - surface.farWidth) * t;
  const x = ((point.x - surface.center) / span + 0.5) * world.width;
  if (x < 0 || x > world.width) return;
  return { x, y: z * world.height };
}

export function surfaceScale(screenY: number, surface: Surface) {
  return (
    0.52 +
    Math.max(
      0,
      Math.min(1, (screenY - surface.far) / (surface.near - surface.far)),
    ) *
      0.6
  );
}

export function surfaceCamera(
  width: number,
  height: number,
  surface: Surface,
  x: number,
) {
  // Keep the lower edge of the artwork and the walking area onscreen.
  const zoom = Math.max(width / surface.width, height / surface.height);
  const half = width / zoom / 2;
  return {
    zoom,
    x: Math.max(half, Math.min(surface.width - half, x)),
    y: surface.height - height / zoom / 2,
  };
}

export function horizontalFollow(
  current: number,
  target: number,
  factor: number,
  viewportWidth: number,
) {
  const delta = target - current;
  // Tiny movements on a narrow canvas should not keep shifting the scenery.
  if (factor < 1 && viewportWidth < 480 && Math.abs(delta) < 12) return current;
  return current + delta * factor;
}

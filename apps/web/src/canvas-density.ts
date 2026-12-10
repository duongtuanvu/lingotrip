/** Bound the drawing surface, not the world. Coordinates stay in CSS pixels. */
export const maxCanvasPixels = 2_500_000;
export type CanvasDensity = 1 | 2 | 3;

export function canvasDensity(
  width: number,
  height: number,
  dpr: number,
  enabled: boolean,
  layered: boolean,
): CanvasDensity {
  if (!enabled || !layered || width <= 0 || height <= 0) return 1;
  if (dpr >= 3 && width * height * 9 <= maxCanvasPixels) return 3;
  if (dpr >= 2 && width * height * 4 <= maxCanvasPixels) return 2;
  return 1;
}

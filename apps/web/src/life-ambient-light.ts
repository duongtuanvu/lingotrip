import type { LifeDayPhase } from "../../../packages/core/life-clock-policy.ts";
import type { Point, World } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";

export const LIFE_AMBIENT_DEPTH = 2990;
const palettes = {
  morning: { color: 0x334d68, alpha: 0 },
  midday: { color: 0x334d68, alpha: 0 },
  afternoon: { color: 0x334d68, alpha: 0 },
  evening: { color: 0x4c4869, alpha: 0.075 },
  night: { color: 0x283956, alpha: 0.14 },
} as const satisfies Record<LifeDayPhase, { color: number; alpha: number }>;

export function lifeAmbientPalette(phase: LifeDayPhase | undefined) {
  return palettes[phase ?? "midday"];
}

export function lifeAmbientBounds(
  world: Pick<World, "width" | "height">,
  project: (point: Point) => Point = layerProject,
) {
  const points = [
    project({ x: 0, y: 0 }),
    project({ x: world.width, y: 0 }),
    project({ x: 0, y: world.height }),
    project({ x: world.width, y: world.height }),
  ];
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  const left = Math.min(...xs) - 160;
  const top = Math.min(...ys) - 240;
  return {
    left,
    top,
    width: Math.max(...xs) + 160 - left,
    height: Math.max(...ys) + 160 - top,
  };
}

import { gameRandom } from "../../../packages/core/game-random.ts";
import type { LifeWeatherCondition } from "../../../packages/core/life-weather.ts";

/** Target no more than 24 small strokes per frame, irrespective of zoom or DPR. */
export const rainStrokeCount = 24;

export function rainPattern(episode: string) {
  const random = gameRandom(`${episode}:streetscape`);
  return Array.from({ length: rainStrokeCount }, () => ({
    x: random.integer(4096) / 4096,
    y: random.integer(4096) / 4096,
    speed: 0.42 + random.integer(29) / 100,
    length: 12 + random.integer(10),
  }));
}

export function weatherLayerAlpha(
  kind: LifeWeatherCondition | undefined,
  dayAlpha: number,
) {
  const weather = kind === "rain" ? 0.055 : kind === "cloudy" ? 0.032 : 0;
  return Math.min(0.17, dayAlpha + weather);
}

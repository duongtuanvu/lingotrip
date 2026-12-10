import { gameRandom } from "./game-random.ts";
import { decodeLifeClock, readLifeCalendar } from "./life-clock.ts";

const outdoors = new Set(["dongcheng", "hutong", "market", "beihai", "palace"]);
const seasons = ["spring", "summer", "autumn", "winter"] as const;
type Season = (typeof seasons)[number];
export type LifeWeatherCondition = "clear" | "cloudy" | "rain";
type Scope = Readonly<{
  mode: string;
  preview: boolean;
  destination: string;
  world: string;
}>;

const periodMinutes = 6 * 60;
const seasonDays = 84;
// Authored for playability, not a climate or weather forecast.
const weights = {
  spring: { rain: 12, cloudy: 30 },
  summer: { rain: 30, cloudy: 27 },
  autumn: { rain: 10, cloudy: 23 },
  winter: { rain: 6, cloudy: 37 },
} as const satisfies Record<Season, { rain: number; cloudy: number }>;

export type LifeWeather = Readonly<{
  episode: string;
  condition: LifeWeatherCondition;
  season: Season;
}>;

/** One Beijing sky per logical time block, even across maps and reloads. */
export function readLifeWeather(
  scope: Scope,
  record: unknown,
): LifeWeather | undefined {
  if (
    scope.mode !== "life" ||
    scope.preview !== true ||
    scope.destination !== "china" ||
    !outdoors.has(scope.world)
  )
    return;
  const clock = decodeLifeClock(record);
  if (!clock) return;
  const { day, minuteOfDay } = readLifeCalendar(clock);
  const season = seasons[Math.floor((day - 1) / seasonDays) % seasons.length];
  const period = Math.floor(minuteOfDay / periodMinutes);
  const episode = `life-weather:v1:beijing:${day}:${period}`;
  const pick = gameRandom(episode).integer(100);
  const { rain, cloudy } = weights[season];
  return {
    episode,
    condition: pick < rain ? "rain" : pick < rain + cloudy ? "cloudy" : "clear",
    season,
  };
}

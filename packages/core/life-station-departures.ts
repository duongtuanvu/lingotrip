import {
  decodeLifeClock,
  LIFE_MINUTES_PER_DAY,
  readLifeCalendar,
} from "./life-clock.ts";

export const lifeStationDemo = {
  world: "dongzhimen",
  board: "train-board",
  first: 360,
  last: 1380,
  interval: 15,
} as const;
export type LifeStationScope = Readonly<{
  mode: string;
  destination: string;
  world: string;
  board: string;
  preview: boolean;
  layered: boolean;
}>;
export type LifeStationDeparture = Readonly<
  | { state: "unsupported" | "unknown"; access: "unchanged" }
  | {
      state: "scheduled";
      day: number;
      minuteOfDay: number;
      minutesUntil: number;
      access: "unchanged";
    }
>;

/** Authored game information only. No real rail timetable or boarding dependency. */
export function readLifeStationDeparture(
  scope: LifeStationScope,
  record: unknown,
): LifeStationDeparture {
  const { world, board, first, last, interval } = lifeStationDemo;
  if (
    scope.mode !== "life" ||
    scope.destination !== "china" ||
    scope.world !== world ||
    scope.board !== board ||
    !scope.preview ||
    !scope.layered
  )
    return { state: "unsupported", access: "unchanged" };
  const clock = decodeLifeClock(record);
  if (!clock) return { state: "unknown", access: "unchanged" };
  const { day, minuteOfDay } = readLifeCalendar(clock);
  const tomorrow = minuteOfDay > last;
  const slot =
    tomorrow || minuteOfDay <= first
      ? first
      : first + Math.ceil((minuteOfDay - first) / interval) * interval;
  return {
    state: "scheduled",
    day: day + (tomorrow ? 1 : 0),
    minuteOfDay: slot,
    minutesUntil: slot - minuteOfDay + (tomorrow ? LIFE_MINUTES_PER_DAY : 0),
    access: "unchanged",
  };
}

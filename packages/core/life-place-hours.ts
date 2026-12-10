import {
  decodeLifeClock,
  LIFE_MINUTES_PER_DAY,
  readLifeCalendar,
} from "./life-clock.ts";

export const lifeConvenienceHours = {
  world: "dongcheng",
  portal: "to-shop",
  target: "convenience",
  opensAt: 8 * 60,
  closesAt: 20 * 60,
} as const;
export const lifeRestaurantHours = {
  world: "hutong",
  portal: "dine",
  target: "restaurant",
  opensAt: 10 * 60,
  closesAt: 21 * 60,
} as const;
export type LifePlaceHoursScope = Readonly<{
  mode: string;
  destination: string;
  world: string;
  portal: string;
  target: string;
  preview: boolean;
  layered: boolean;
}>;
type Opening = Readonly<{
  day: number;
  minuteOfDay: number;
  minutesUntil: number;
}>;
export type LifePlaceHoursView = Readonly<
  | { state: "unsupported"; access: "unchanged" }
  | { state: "unknown"; access: "unchanged" }
  | { state: "open"; access: "unchanged"; closesAt: number }
  | { state: "closed"; access: "unchanged"; nextOpening: Opening }
>;

/** Advisory hours: opening to customers differs from the retail career shift. */
export function readLifePlaceHours(
  scope: LifePlaceHoursScope,
  savedClock: unknown,
): LifePlaceHoursView {
  const venue = [lifeConvenienceHours, lifeRestaurantHours].find(
    ({ world, portal, target }) =>
      scope.world === world &&
      scope.portal === portal &&
      scope.target === target,
  );
  if (!venue) return { state: "unsupported", access: "unchanged" };
  const { opensAt, closesAt } = venue;
  if (
    scope.mode !== "life" ||
    scope.destination !== "china" ||
    !scope.preview ||
    !scope.layered
  )
    return { state: "unsupported", access: "unchanged" };
  const clock = decodeLifeClock(savedClock);
  if (!clock) return { state: "unknown", access: "unchanged" };
  const { day, minuteOfDay } = readLifeCalendar(clock);
  if (minuteOfDay >= opensAt && minuteOfDay < closesAt)
    return { state: "open", access: "unchanged", closesAt };
  const tomorrow = minuteOfDay >= closesAt;
  return {
    state: "closed",
    access: "unchanged",
    nextOpening: {
      day: day + (tomorrow ? 1 : 0),
      minuteOfDay: opensAt,
      minutesUntil:
        opensAt - minuteOfDay + (tomorrow ? LIFE_MINUTES_PER_DAY : 0),
    },
  };
}

/** A confirmed closed window only restricts customer ingress, never recovery or work. */
export function resolveLifeShopEntry(
  hours: LifePlaceHoursView,
  staff: boolean,
): Readonly<{ allowed: true } | { allowed: false; nextOpening: Opening }> {
  return !staff && hours.state === "closed"
    ? { allowed: false, nextOpening: hours.nextOpening }
    : { allowed: true };
}

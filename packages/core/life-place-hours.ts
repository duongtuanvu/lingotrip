import {
  decodeLifeClock,
  LIFE_MINUTES_PER_DAY,
  lifeWeekdays,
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
export const lifeOfficeHours = {
  world: "dongcheng",
  portal: "life-office-door",
  target: "beijing-life-office",
  opensAt: 9 * 60,
  closesAt: 17 * 60,
  weekdays: ["monday", "tuesday", "wednesday", "thursday", "friday"],
} as const;
export const lifeHourVenues = [
  lifeConvenienceHours,
  lifeRestaurantHours,
  lifeOfficeHours,
] as const;
export type LifeHourVenue = (typeof lifeHourVenues)[number];
export type LifePlaceHoursDisplay = Readonly<{
  venue: LifeHourVenue;
  view: LifePlaceHoursView;
}>;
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
  const venue = lifeHourVenues.find(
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
  const { day, minuteOfDay, weekday } = readLifeCalendar(clock);
  const works = (value: (typeof lifeWeekdays)[number]) =>
    !("weekdays" in venue) || venue.weekdays.some((entry) => entry === value);
  const today = works(weekday);
  if (today && minuteOfDay >= opensAt && minuteOfDay < closesAt)
    return { state: "open", access: "unchanged", closesAt };
  let offset = today && minuteOfDay < opensAt ? 0 : 1;
  const current = lifeWeekdays.indexOf(weekday);
  while (!works(lifeWeekdays[(current + offset) % lifeWeekdays.length]))
    offset++;
  return {
    state: "closed",
    access: "unchanged",
    nextOpening: {
      day: day + offset,
      minuteOfDay: opensAt,
      minutesUntil: opensAt - minuteOfDay + offset * LIFE_MINUTES_PER_DAY,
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

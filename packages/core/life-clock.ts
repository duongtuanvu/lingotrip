export const LIFE_MINUTES_PER_DAY = 24 * 60;
export const LIFE_DAYS_PER_WEEK = 7;

/** Logical time within a Life playthrough; minute zero is Monday at 00:00. */
export type LifeClock = Readonly<{
  version: 1;
  elapsedMinutes: number;
}>;

export const lifeWeekdays = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

export type LifeCalendar = Readonly<{
  /** One-based numbers for display and schedules. */
  day: number;
  week: number;
  weekday: (typeof lifeWeekdays)[number];
  minuteOfDay: number;
  hour: number;
  minute: number;
}>;

function validMinutes(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function requireMinutes(value: number): number {
  if (!validMinutes(value)) throw new RangeError("Invalid logical minutes");
  return value + 0;
}

/** Start at a caller-selected logical minute without reading any device clock. */
export function createLifeClock(elapsedMinutes = 0): LifeClock {
  return { version: 1, elapsedMinutes: requireMinutes(elapsedMinutes) };
}

/** Validate a deserialized record. Unknown versions are not silently reset. */
export function decodeLifeClock(record: unknown): LifeClock | undefined {
  if (!record || typeof record !== "object" || Array.isArray(record))
    return undefined;
  if (
    !Object.hasOwn(record, "version") ||
    !Object.hasOwn(record, "elapsedMinutes")
  )
    return undefined;
  const { version, elapsedMinutes } = record as Record<string, unknown>;
  if (version !== 1 || !validMinutes(elapsedMinutes)) return undefined;
  return createLifeClock(elapsedMinutes);
}

/** Only an explicit advance can progress time; a save never advances while away. */
export function advanceLifeClock(clock: LifeClock, minutes: number): LifeClock {
  const delta = requireMinutes(minutes);
  const elapsed = requireMinutes(clock.elapsedMinutes);
  if (delta > Number.MAX_SAFE_INTEGER - elapsed)
    throw new RangeError("Logical clock overflow");
  return createLifeClock(elapsed + delta);
}

/** Derive all calendar fields from one stored minute, with no date or locale dependence. */
export function readLifeCalendar(clock: LifeClock): LifeCalendar {
  const elapsed = requireMinutes(clock.elapsedMinutes);
  const minuteOfDay = elapsed % LIFE_MINUTES_PER_DAY;
  const days = (elapsed - minuteOfDay) / LIFE_MINUTES_PER_DAY;
  const dayOfWeek = days % LIFE_DAYS_PER_WEEK;
  const minute = minuteOfDay % 60;
  return {
    day: days + 1,
    week: (days - dayOfWeek) / LIFE_DAYS_PER_WEEK + 1,
    weekday: lifeWeekdays[dayOfWeek],
    minuteOfDay,
    hour: (minuteOfDay - minute) / 60,
    minute,
  };
}

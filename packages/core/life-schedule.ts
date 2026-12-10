import type { LifeCharacter } from "./life-character.ts";
import {
  LIFE_DAYS_PER_WEEK,
  LIFE_MINUTES_PER_DAY,
  lifeWeekdays,
  readLifeCalendar,
  type LifeClock,
} from "./life-clock.ts";

type LifeRole = LifeCharacter["role"];
type Weekday = (typeof lifeWeekdays)[number];

type WeeklySession = Readonly<{
  kind: "work" | "study";
  weekdays: readonly Weekday[];
  startMinuteOfDay: number;
  endMinuteOfDay: number;
}>;

const weekdays = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
] as const;

// Fictional schedules for Life gameplay, not real educational or employment rules.
const lifeSchedules = {
  logistics: {
    kind: "work",
    weekdays,
    startMinuteOfDay: 8 * 60,
    endMinuteOfDay: 12 * 60,
  },
  hospitality: {
    kind: "work",
    weekdays: ["wednesday", "thursday", "friday", "saturday", "sunday"],
    startMinuteOfDay: 14 * 60,
    endMinuteOfDay: 18 * 60,
  },
  retail: {
    kind: "work",
    weekdays,
    startMinuteOfDay: 8 * 60,
    endMinuteOfDay: 12 * 60,
  },
  restaurant: {
    kind: "work",
    weekdays,
    startMinuteOfDay: 8 * 60,
    endMinuteOfDay: 12 * 60,
  },
  factory: {
    kind: "work",
    weekdays,
    startMinuteOfDay: 8 * 60,
    endMinuteOfDay: 12 * 60,
  },
  office: {
    kind: "work",
    weekdays,
    startMinuteOfDay: 8 * 60,
    endMinuteOfDay: 12 * 60,
  },
  student: {
    kind: "study",
    weekdays,
    startMinuteOfDay: 9 * 60,
    endMinuteOfDay: 12 * 60,
  },
} as const satisfies Record<LifeRole, WeeklySession>;

export type LifeScheduleSession = Readonly<{
  kind: WeeklySession["kind"];
  day: number;
  weekday: Weekday;
  startMinuteOfDay: number;
  endMinuteOfDay: number;
}>;

export type LifeScheduleStatus = Readonly<{
  dayStatus: "active" | "upcoming" | "finished" | "off";
  today: LifeScheduleSession | null;
  next: LifeScheduleSession;
  /** A relative value avoids overflowing the absolute clock at its horizon. */
  minutesUntilNext: number;
}>;

/** Uses only in-game time; viewing the schedule does not move either clock. */
export function readLifeSchedule(
  role: LifeRole,
  clock: LifeClock,
): LifeScheduleStatus {
  const plan: WeeklySession = lifeSchedules[role];
  const { day, weekday, minuteOfDay } = readLifeCalendar(clock);
  const session = (offset: number, date: Weekday): LifeScheduleSession => ({
    kind: plan.kind,
    day: day + offset,
    weekday: date,
    startMinuteOfDay: plan.startMinuteOfDay,
    endMinuteOfDay: plan.endMinuteOfDay,
  });

  const today = plan.weekdays.includes(weekday) ? session(0, weekday) : null;
  if (today && minuteOfDay < today.startMinuteOfDay) {
    return {
      dayStatus: "upcoming",
      today,
      next: today,
      minutesUntilNext: today.startMinuteOfDay - minuteOfDay,
    };
  }
  const dayStatus = !today
    ? "off"
    : minuteOfDay < today.endMinuteOfDay
      ? "active"
      : "finished";

  const weekdayIndex = lifeWeekdays.indexOf(weekday);
  for (let offset = 1; offset <= LIFE_DAYS_PER_WEEK; offset++) {
    const date = lifeWeekdays[(weekdayIndex + offset) % LIFE_DAYS_PER_WEEK];
    if (plan.weekdays.includes(date)) {
      const next = session(offset, date);
      return {
        dayStatus,
        today,
        next,
        minutesUntilNext:
          offset * LIFE_MINUTES_PER_DAY + next.startMinuteOfDay - minuteOfDay,
      };
    }
  }
  throw new Error("A Life role must have at least one scheduled day");
}

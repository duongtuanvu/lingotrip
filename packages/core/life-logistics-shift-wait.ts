import {
  LIFE_DAYS_PER_WEEK,
  LIFE_MINUTES_PER_DAY,
  decodeLifeClock,
} from "./life-clock.ts";
import { readLifeSchedule } from "./life-schedule.ts";
import { findLifeShiftBoundary } from "./life-shift-boundary.ts";

/** Offers a wait exactly to the earliest scheduled logistics start, without advancing time. */
export function getLifeLogisticsShiftWait(clock: unknown): number {
  const current = decodeLifeClock(clock);
  if (!current) return 0;
  const schedule = readLifeSchedule("logistics", current);
  if (schedule.dayStatus === "active") return 0;
  const minutes = schedule.minutesUntilNext;
  if (
    !Number.isSafeInteger(minutes) ||
    minutes < 1 ||
    minutes > LIFE_DAYS_PER_WEEK * LIFE_MINUTES_PER_DAY ||
    minutes > Number.MAX_SAFE_INTEGER - current.elapsedMinutes
  )
    return 0;
  const boundary = findLifeShiftBoundary("logistics", current, minutes);
  return boundary?.kind === "start" &&
    boundary.minutesUntilBoundary === minutes &&
    boundary.remainingMinutes === 0 &&
    !boundary.skipsEntireSession
    ? minutes
    : 0;
}

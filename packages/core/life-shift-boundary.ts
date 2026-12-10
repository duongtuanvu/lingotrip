import {
  decodeLifeClock,
  readLifeCalendar,
  type LifeClock,
} from "./life-clock.ts";
import { readLifeSchedule, type LifeScheduleSession } from "./life-schedule.ts";

export type LifeShiftBoundary = Readonly<{
  kind: "start" | "end";
  session: LifeScheduleSession;
  minutesUntilBoundary: number;
  atElapsedMinutes: number;
  remainingMinutes: number;
  /** True when a future session opens and closes within the proposed wait. */
  skipsEntireSession: boolean;
}>;

/**
 * Return the first role-specific boundary in (current, proposed], inclusive
 * of the target and exclusive of the origin. Reuse the current role schedule;
 * no iteration across the requested wait, even when it spans many weeks.
 * Invalid/overflowing waits never produce a boundary.
 */
export function findLifeShiftBoundary(
  role: Parameters<typeof readLifeSchedule>[0],
  clock: LifeClock,
  minutes: number,
): LifeShiftBoundary | undefined {
  const current = decodeLifeClock(clock);
  if (
    !current ||
    !Number.isSafeInteger(minutes) ||
    minutes < 1 ||
    minutes > Number.MAX_SAFE_INTEGER - current.elapsedMinutes
  )
    return;

  const schedule = readLifeSchedule(role, current);
  const active = schedule.dayStatus === "active" ? schedule.today : null;
  const session = active ?? schedule.next;
  const offset = active
    ? active.endMinuteOfDay - readLifeCalendar(current).minuteOfDay
    : schedule.minutesUntilNext;
  if (offset <= 0 || offset > minutes) return;

  const remainingMinutes = minutes - offset;
  return {
    kind: active ? "end" : "start",
    session,
    minutesUntilBoundary: offset,
    atElapsedMinutes: current.elapsedMinutes + offset,
    remainingMinutes,
    skipsEntireSession:
      !active &&
      remainingMinutes >= session.endMinuteOfDay - session.startMinuteOfDay,
  };
}

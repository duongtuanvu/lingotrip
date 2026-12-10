import { readLifeCalendar, type LifeClock } from "./life-clock.ts";

/** Preview speeds, in game minutes earned per one active real minute. */
export const lifeClockRates = { slow: 5, normal: 10, fast: 20 } as const;
export type LifeClockRate = keyof typeof lifeClockRates;

/** Drop suspended/unobserved gaps; the driver should sample every 250–500 ms. */
export const LIFE_CLOCK_MAX_GAP_MS = 2_000;
const unitsPerGameMinute = 60_000;

/** Ephemeral accounting state, not a second saved clock. */
export type LifeClockPulseSession = Readonly<{
  nowMs: number;
  rate: LifeClockRate;
  generation: number;
  remainder: number;
}>;
export type LifeClockPulse = Readonly<{
  /** Nonnegative integer monotonic time (e.g. floor of performance.now()). */
  nowMs: number;
  eligible: boolean;
  rate: LifeClockRate;
  /** Driver increments this at lifecycle/session discontinuities. */
  generation: number;
}>;

export type LifeClockPulseResult = Readonly<{
  session: LifeClockPulseSession | undefined;
  addedMinutes: number;
}>;

/**
 * Count only consecutive observed foreground gameplay. Persist only successful
 * whole-minute updates through the existing clock mutation and CAS, never this
 * session. Drop the fractional remainder if eligibility/generation changes,
 * the time source rolls back, or a gap cannot be observed.
 */
export function sampleLifeClockPulse(
  previous: LifeClockPulseSession | undefined,
  input: LifeClockPulse,
): LifeClockPulseResult {
  const { nowMs, eligible, rate, generation } = input;
  if (
    eligible !== true ||
    !Object.hasOwn(lifeClockRates, rate) ||
    !Number.isSafeInteger(nowMs) ||
    nowMs < 0 ||
    !Number.isSafeInteger(generation) ||
    generation < 0
  )
    return { session: undefined, addedMinutes: 0 };

  const reanchor = (remainder = 0): LifeClockPulseResult => ({
    session: { nowMs, rate, generation, remainder },
    addedMinutes: 0,
  });
  if (!previous || previous.generation !== generation) return reanchor();
  const delta = nowMs - previous.nowMs;
  if (delta < 0 || delta > LIFE_CLOCK_MAX_GAP_MS) return reanchor();
  // Preserve the legitimately observed fraction, but don't charge the
  // interval spanning the speed switch at either speed.
  if (rate !== previous.rate) return reanchor(previous.remainder);
  const units = previous.remainder + delta * lifeClockRates[rate];
  const remainder = units % unitsPerGameMinute;
  return {
    session: { nowMs, rate, generation, remainder },
    addedMinutes: (units - remainder) / unitsPerGameMinute,
  };
}

export type LifeDayPhase =
  | "night"
  | "morning"
  | "midday"
  | "afternoon"
  | "evening";

/** The same game minute controls the presentation, schedule and clock HUD. */
export function readLifeDayPhase(clock: LifeClock): LifeDayPhase {
  const { minuteOfDay } = readLifeCalendar(clock);
  if (minuteOfDay < 6 * 60 || minuteOfDay >= 21 * 60) return "night";
  if (minuteOfDay < 11 * 60) return "morning";
  if (minuteOfDay < 14 * 60) return "midday";
  if (minuteOfDay < 18 * 60) return "afternoon";
  return "evening";
}

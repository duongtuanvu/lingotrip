import {
  sampleLifeClockPulse,
  type LifeClockPulseSession,
  type LifeClockRate,
} from "../../../packages/core/life-clock-policy.ts";

type DriverOptions = Readonly<{
  nowMs: () => number;
  /** Include current Life/foreground/lease/panel/player-control conditions. */
  isEligible: () => boolean;
  /**
   * Use the canonical clock CAS once. Recheck canCommit inside its short lock
   * immediately before writing. Return true only if the update was persisted.
   */
  commit: (minutes: number, canCommit: () => boolean) => Promise<boolean>;
}>;

export type LifeClockDriverResult =
  | "idle"
  | "pending"
  | "committed"
  | "discarded";

/**
 * Minimal ephemeral driver. It owns neither the schedule nor saved time, and
 * never holds a persistence lock while waiting for the next sample.
 */
export function createLifeClockDriver({
  nowMs,
  isEligible,
  commit,
}: DriverOptions) {
  let pending = false;
  let session: LifeClockPulseSession | undefined;
  let epoch = Symbol();

  function invalidate() {
    session = undefined;
    epoch = Symbol();
  }

  async function pulse(rate: LifeClockRate): Promise<LifeClockDriverResult> {
    if (!isEligible()) {
      invalidate();
      return "idle";
    }
    if (pending) {
      // Never bank time while a queued/slow write is unsettled.
      session = undefined;
      return "pending";
    }

    const result = sampleLifeClockPulse(session, {
      nowMs: Math.floor(nowMs()),
      eligible: true,
      rate,
      // Invalidation already discards the anchor; the token also invalidates
      // any in-flight guard independently of the pure policy's generation.
      generation: 0,
    });
    session = result.session;
    if (!result.addedMinutes) return "idle";

    const acceptedEpoch = epoch;
    const canCommit = () => acceptedEpoch === epoch && isEligible();
    pending = true;
    try {
      if (await commit(result.addedMinutes, canCommit)) return "committed";
    } catch {
      // The storage adapter should fail closed; a thrown write cannot replay.
    } finally {
      pending = false;
    }
    invalidate();
    return "discarded";
  }

  return { pulse, invalidate };
}

import { readApartmentLease } from "./life-apartment-lease.ts";
import {
  advanceLifeClock,
  decodeLifeClock,
  type LifeClock,
} from "./life-clock.ts";
import { lifeHome } from "./life-worlds.ts";

export type HomeRoutineScope = Readonly<{
  mode: unknown;
  destination: unknown;
  world: unknown;
}>;
export type HomeRoutineTerms = Readonly<{
  leaseId: string;
  before: number;
  after: number;
}>;
export type HomeRoutineResult =
  | { ok: true; clock: LifeClock }
  | { ok: false; reason: "unavailable" | "changed" };
const home = { destination: "china", world: lifeHome.world } as const;

/** Create clock candidates only. The authorized appliance must independently guard persisted writes. */
export function planHomeRoutineClock(
  scope: HomeRoutineScope,
  inventory: unknown,
  clock: unknown,
  minutes: number,
) {
  if (
    scope.mode !== "life" ||
    scope.destination !== home.destination ||
    scope.world !== home.world ||
    !Number.isSafeInteger(minutes) ||
    minutes < 1
  )
    return;
  const time = decodeLifeClock(clock);
  if (!time || !Number.isSafeInteger(time.elapsedMinutes + minutes)) return;
  const lease = readApartmentLease(home, inventory, time);
  if (!lease) return;
  const next = advanceLifeClock(time, minutes);
  if (readApartmentLease(home, inventory, next)?.id !== lease.id) return;
  return {
    terms: Object.freeze({
      leaseId: lease.id,
      before: time.elapsedMinutes,
      after: next.elapsedMinutes,
    }),
    clock: next,
  };
}

export function compareHomeRoutineClock(
  expected: ReturnType<typeof planHomeRoutineClock>,
  approved: HomeRoutineTerms,
): HomeRoutineResult {
  if (!expected || !approved) return { ok: false, reason: "unavailable" };
  if (
    approved.leaseId !== expected.terms.leaseId ||
    approved.before !== expected.terms.before ||
    approved.after !== expected.terms.after
  )
    return { ok: false, reason: "changed" };
  return { ok: true, clock: expected.clock };
}

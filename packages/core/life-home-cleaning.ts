import { readLifeHomeMeal } from "./life-home-meal.ts";
import {
  compareHomeRoutineClock,
  planHomeRoutineClock,
  type HomeRoutineScope,
  type HomeRoutineTerms,
} from "./life-home-routine-clock.ts";
import type { LifeClock } from "./life-clock.ts";

export const LIFE_HOME_CLEANING_MINUTES = 5;
export type HomeCleaningTerms = HomeRoutineTerms &
  Readonly<{ action: "clean-table" }>;
type Unavailable = { ok: false; reason: "unavailable" | "table-occupied" };
type Plan =
  | { ok: true; terms: HomeCleaningTerms; clock: LifeClock }
  | Unavailable;

/** Wiping the table is separate from clearing the plate through the meal routine. */
export function planLifeHomeCleaning(
  scope: HomeRoutineScope,
  inventory: unknown,
  clock: unknown,
): Plan {
  const candidate = planHomeRoutineClock(
    scope,
    inventory,
    clock,
    LIFE_HOME_CLEANING_MINUTES,
  );
  if (!candidate) return { ok: false, reason: "unavailable" };
  const meal = readLifeHomeMeal(scope, inventory);
  if (!meal) return { ok: false, reason: "unavailable" };
  const stage = meal.current?.stage;
  if (stage === "served" || stage === "eaten")
    return { ok: false, reason: "table-occupied" };
  return {
    ok: true,
    terms: Object.freeze({ ...candidate.terms, action: "clean-table" }),
    clock: candidate.clock,
  };
}

/** Recheck the authoritative state under lock. The caller must verify live table presence. */
export function confirmLifeHomeCleaning(
  scope: HomeRoutineScope,
  inventory: unknown,
  clock: unknown,
  approved: HomeCleaningTerms,
) {
  const candidate = planLifeHomeCleaning(scope, inventory, clock);
  if (!candidate.ok) return candidate;
  if (approved?.action !== candidate.terms.action)
    return { ok: false, reason: "changed" } as const;
  return compareHomeRoutineClock(candidate, approved);
}

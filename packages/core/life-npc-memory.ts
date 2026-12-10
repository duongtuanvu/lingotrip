import { readInventory } from "./inventory.ts";
import {
  getLifeHotelTrainingOffer,
  lifeHotelTrainingTarget,
} from "./life-hotel-training.ts";
import { createLifeClock, LIFE_MINUTES_PER_DAY } from "./life-clock.ts";

export type LifeNpcMemory = Readonly<{
  id: "completed-hotel-training";
  npc: typeof lifeHotelTrainingTarget.npc;
  firstPracticeDay: number;
}>;

const wagePrefix = "life-wage-";
const trainingId =
  /^life-wage-hotel-wang-training-d([1-9][0-9]{0,12})-s(0|[1-9][0-9]{0,3})$/u;

/** A single bounded fact, derived from the first persisted eligible receipt. */
export function readLifeNpcMemory(
  context: unknown,
  inventory: unknown,
): LifeNpcMemory | undefined {
  if (!context || typeof context !== "object" || Array.isArray(context)) return;
  const scope = context as Record<string, unknown>;
  const expected = {
    mode: "life",
    destination: "china",
    world: lifeHotelTrainingTarget.world,
    npc: lifeHotelTrainingTarget.npc,
  } as const;
  if (
    !Object.entries(expected).every(
      ([key, value]) => Object.hasOwn(scope, key) && scope[key] === value,
    )
  )
    return;
  const state = readInventory(inventory, "beijing");
  if (state?.openingFen !== 0) return;

  for (const { id, deltaFen } of state.wallet) {
    const match = trainingId.exec(id);
    if (!match) continue;
    const day = Number(match[1]);
    const minuteOfDay = Number(match[2]);
    if (
      minuteOfDay >= LIFE_MINUTES_PER_DAY ||
      day - 1 >
        Math.floor(
          (Number.MAX_SAFE_INTEGER - minuteOfDay) / LIFE_MINUTES_PER_DAY,
        )
    )
      continue;

    const elapsed = (day - 1) * LIFE_MINUTES_PER_DAY + minuteOfDay;
    if (!Number.isSafeInteger(elapsed)) continue;
    // Reconstruct the actual G08 offer at the claimed shift start. The generic
    // ledger alone validates money, not whether this is a real training shift.
    const offer = getLifeHotelTrainingOffer(
      { ...expected, role: "hospitality" },
      createLifeClock(elapsed),
    );
    if (
      !offer ||
      id !== wagePrefix + offer.shiftId ||
      deltaFen !== offer.amountFen
    )
      continue;
    return {
      id: "completed-hotel-training",
      npc: lifeHotelTrainingTarget.npc,
      firstPracticeDay: day,
    };
  }
}

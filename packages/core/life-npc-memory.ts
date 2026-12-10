import { readInventory } from "./inventory.ts";
import {
  getLifeHotelTrainingOffer,
  lifeHotelTrainingTarget,
} from "./life-hotel-training.ts";
import {
  createLifeClock,
  decodeLifeClock,
  LIFE_MINUTES_PER_DAY,
  readLifeCalendar,
} from "./life-clock.ts";
import { logisticsDay, logisticsTargets } from "./life-logistics-shift.ts";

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

export type LifeLogisticsNpcMemory = Readonly<{
  id: "market-first-paid-handoff";
  npc: typeof logisticsTargets.npc;
  firstWorkDay: number;
  relationship: "work-acquaintance";
}>;
const logisticsMemoryScope = {
  mode: "life",
  destination: "china",
  world: logisticsTargets.world,
  role: "logistics",
  npc: logisticsTargets.npc,
} as const;
const logisticsReceipt = /^life-wage-logistics-day-([1-9][0-9]{0,12})$/u;
// The historical H04 receipt amount is not a new payment policy.
const h04ReceiptFen = 600;
const firstShiftMinute = 8 * 60;

/** Old and new payroll share the same exact per-day, earned Life receipt. */
export function readFirstLifeLogisticsPaidDay(
  context: unknown,
  inventory: unknown,
  clock: unknown,
): number | undefined {
  if (!context || typeof context !== "object" || Array.isArray(context)) return;
  const scope = context as Record<string, unknown>;
  if (
    !Object.entries(logisticsMemoryScope).every(
      ([key, value]) => Object.hasOwn(scope, key) && scope[key] === value,
    )
  )
    return;
  const now = decodeLifeClock(clock);
  const saved = readInventory(inventory, "beijing");
  if (!now || saved?.openingFen !== 0) return;
  const { day: currentDay, minuteOfDay } = readLifeCalendar(now);
  let firstWorkDay: number | undefined;
  for (const entry of saved.wallet) {
    if (entry.deltaFen !== h04ReceiptFen) continue;
    const matched = logisticsReceipt.exec(entry.id);
    if (!matched) continue;
    const day = Number(matched[1]);
    if (
      !Number.isSafeInteger(day) ||
      day > currentDay ||
      (day === currentDay && minuteOfDay < firstShiftMinute) ||
      day - 1 >
        Math.floor(
          (Number.MAX_SAFE_INTEGER - firstShiftMinute) / LIFE_MINUTES_PER_DAY,
        )
    )
      continue;
    const shiftClock = createLifeClock(
      (day - 1) * LIFE_MINUTES_PER_DAY + firstShiftMinute,
    );
    if (logisticsDay(logisticsMemoryScope, shiftClock) !== day) continue;
    if (firstWorkDay === undefined || day < firstWorkDay) firstWorkDay = day;
  }
  return firstWorkDay;
}

/** Read-only memory on a later logical day, not a trust counter or payment. */
export function readLifeLogisticsNpcMemory(
  context: unknown,
  inventory: unknown,
  clock: unknown,
): LifeLogisticsNpcMemory | undefined {
  const now = decodeLifeClock(clock);
  if (!now) return;
  const firstWorkDay = readFirstLifeLogisticsPaidDay(context, inventory, now);
  if (firstWorkDay === undefined || firstWorkDay >= readLifeCalendar(now).day)
    return;
  return {
    id: "market-first-paid-handoff",
    npc: logisticsTargets.npc,
    firstWorkDay,
    relationship: "work-acquaintance",
  };
}

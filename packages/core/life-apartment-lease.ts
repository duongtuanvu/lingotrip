import {
  advanceLifeClock,
  decodeLifeClock,
  LIFE_MINUTES_PER_DAY,
  readLifeCalendar,
} from "./life-clock.ts";
import { readInventory, transactInventory } from "./inventory.ts";
import type { LifeDestination } from "./life-character.ts";
import { lifeHome } from "./life-worlds.ts";

export const apartmentLease = {
  nights: 14,
  priceFen: 3500,
  checkoutMinute: 720,
} as const;
export type ApartmentLeaseScope = Readonly<{
  destination: LifeDestination;
  world: string;
}>;
export type ApartmentLeaseQuote = Readonly<{
  id: string;
  day: number;
  checkoutDay: number;
  priceFen: 3500;
  walletRevision: number;
}>;
const idForDay = (day: number) => `life-expense-apartment-lease-d${day}`;
const allowed = (scope: ApartmentLeaseScope) =>
  scope.destination === "china" && scope.world === lifeHome.world;
const ledger = (input: unknown) => {
  const result = readInventory(input, "beijing");
  return result?.openingFen === 0 ? result : undefined;
};

export function readApartmentLease(
  scope: ApartmentLeaseScope,
  input: unknown,
  clock: unknown,
) {
  if (!allowed(scope)) return;
  const time = decodeLifeClock(clock);
  const state = ledger(input);
  if (!time || !state) return;
  const { day, minuteOfDay } = readLifeCalendar(time);
  for (const { id, deltaFen } of state.wallet) {
    if (deltaFen !== -apartmentLease.priceFen) continue;
    const match = /^life-expense-apartment-lease-d([1-9][0-9]{0,12})$/u.exec(
      id,
    );
    if (!match) continue;
    const startDay = Number(match[1]);
    const checkoutDay = startDay + apartmentLease.nights;
    if (
      startDay <= day &&
      (day < checkoutDay ||
        (day === checkoutDay && minuteOfDay < apartmentLease.checkoutMinute))
    )
      return { id, startDay, checkoutDay };
  }
}

export function quoteApartmentLease(
  scope: ApartmentLeaseScope,
  input: unknown,
  clock: unknown,
): ApartmentLeaseQuote | undefined {
  if (!allowed(scope)) return;
  const time = decodeLifeClock(clock);
  const state = ledger(input);
  if (!time || !state || readApartmentLease(scope, state, time)) return;
  const { day, minuteOfDay } = readLifeCalendar(time);
  if (
    time.elapsedMinutes - minuteOfDay >
    Number.MAX_SAFE_INTEGER -
      apartmentLease.nights * LIFE_MINUTES_PER_DAY -
      apartmentLease.checkoutMinute
  )
    return;
  return {
    id: idForDay(day),
    day,
    checkoutDay: day + apartmentLease.nights,
    priceFen: apartmentLease.priceFen,
    walletRevision: state.applied.length,
  };
}

export function confirmApartmentLease(
  scope: ApartmentLeaseScope,
  input: unknown,
  clock: unknown,
  quote: ApartmentLeaseQuote,
) {
  if (!allowed(scope)) return { ok: false, reason: "invalid" } as const;
  const state = ledger(input);
  if (!state || !quote) return { ok: false, reason: "invalid" } as const;
  if (state.applied.includes(quote.id))
    return { ok: false, reason: "duplicate" } as const;
  if (readApartmentLease(scope, state, clock))
    return { ok: false, reason: "active-stay" } as const;
  const checked = quoteApartmentLease(scope, state, clock);
  if (
    !checked ||
    quote.id !== checked.id ||
    quote.day !== checked.day ||
    quote.checkoutDay !== checked.checkoutDay ||
    quote.priceFen !== checked.priceFen ||
    quote.walletRevision !== checked.walletRevision
  )
    return { ok: false, reason: "changed" } as const;
  return transactInventory(state, {
    id: checked.id,
    type: "debit",
    fen: checked.priceFen,
  });
}

export function apartmentRest(
  scope: ApartmentLeaseScope,
  input: unknown,
  clock: unknown,
) {
  const time = decodeLifeClock(clock);
  if (!time) return;
  const stay = readApartmentLease(scope, input, time);
  const { day } = readLifeCalendar(time);
  if (!stay || day >= stay.checkoutDay) return;
  const target = day * LIFE_MINUTES_PER_DAY + 480;
  if (!Number.isSafeInteger(target)) return;
  return advanceLifeClock(time, target - time.elapsedMinutes);
}

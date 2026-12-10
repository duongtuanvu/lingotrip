import {
  apartmentLease,
  readApartmentLease,
  type ApartmentLeaseScope,
} from "./life-apartment-lease.ts";
import { decodeLifeClock, LIFE_MINUTES_PER_DAY } from "./life-clock.ts";
import { readInventory, transactInventory } from "./inventory.ts";
import { lifeHome } from "./life-worlds.ts";

export const APARTMENT_RENEWAL_WINDOW_DAYS = 3;
const leasePrefix = /^life-expense-apartment-lease(?:-|$)/u;
const leaseId = /^life-expense-apartment-lease-d([1-9][0-9]{0,12})$/u;

export type ApartmentRenewalQuote = Readonly<{
  id: string;
  activeLeaseId: string;
  startDay: number;
  checkoutDay: number;
  checkoutMinute: typeof apartmentLease.checkoutMinute;
  nights: typeof apartmentLease.nights;
  priceFen: typeof apartmentLease.priceFen;
  expectedElapsedMinutes: number;
  expectedRevision: string;
}>;

function snapshot(scope: ApartmentLeaseScope, input: unknown, clock: unknown) {
  if (!scope || scope.destination !== "china" || scope.world !== lifeHome.world)
    return;
  const time = decodeLifeClock(clock);
  const ledger = readInventory(input, "beijing");
  if (!time || !ledger || ledger.openingFen !== 0) return;
  const leases = new Map<string, number>();
  let lastCheckout = 0;
  for (const row of ledger.wallet) {
    if (!leasePrefix.test(row.id)) continue;
    const match = leaseId.exec(row.id);
    const day = Number(match?.[1]);
    if (
      !match ||
      day < lastCheckout ||
      row.deltaFen !== -apartmentLease.priceFen
    )
      return;
    lastCheckout = day + apartmentLease.nights;
    if (!Number.isSafeInteger(checkoutAt(lastCheckout))) return;
    leases.set(row.id, day);
  }
  if (ledger.applied.some((id) => leasePrefix.test(id) && !leases.has(id)))
    return;
  return { time, ledger, leases };
}

function checkoutAt(day: number): number {
  return (day - 1) * LIFE_MINUTES_PER_DAY + apartmentLease.checkoutMinute;
}

function evaluate(scope: ApartmentLeaseScope, input: unknown, clock: unknown) {
  const current = snapshot(scope, input, clock);
  if (!current) return { view: { state: "invalid" } as const };
  const { time, ledger, leases } = current;
  const active = readApartmentLease(scope, ledger, time);
  if (!active) return { view: { state: "no-active-lease" } as const };
  const { id: activeLeaseId, checkoutDay } = active;
  const renewalCheckoutDay = checkoutDay + apartmentLease.nights;
  const linkedStart = checkoutDay;
  const id = `life-expense-apartment-lease-d${linkedStart}`;
  if (
    !leaseId.test(id) ||
    !Number.isSafeInteger(checkoutAt(renewalCheckoutDay))
  )
    return { view: { state: "invalid" } as const };
  const remaining = checkoutAt(checkoutDay) - time.elapsedMinutes;
  // Scheduled renewals start exactly at the existing lease's checkout. A future
  // reservation with any other start must not be silently overwritten.
  const starts = [...leases.values()].filter((day) => day > active.startDay);
  if (starts.some((day) => day !== linkedStart))
    return { view: { state: "invalid" } as const };
  const state = leases.has(id)
    ? "already-renewed"
    : remaining <= 0 ||
        remaining > APARTMENT_RENEWAL_WINDOW_DAYS * LIFE_MINUTES_PER_DAY
      ? "too-early"
      : ledger.fen < apartmentLease.priceFen
        ? "insufficient-funds"
        : "available";
  return {
    view: {
      state,
      activeLeaseId,
      checkoutDay,
      renewalCheckoutDay,
      ...apartmentLease,
    },
    time,
    ledger,
    id,
  };
}

export function readApartmentRenewal(
  scope: ApartmentLeaseScope,
  input: unknown,
  clock: unknown,
) {
  return evaluate(scope, input, clock).view;
}

export function quoteApartmentRenewal(
  scope: ApartmentLeaseScope,
  input: unknown,
  clock: unknown,
): ApartmentRenewalQuote | undefined {
  const { view, time, ledger, id } = evaluate(scope, input, clock);
  if (view.state !== "available" || !time || !ledger || !id) return;
  return {
    id,
    activeLeaseId: view.activeLeaseId,
    startDay: view.checkoutDay,
    checkoutDay: view.renewalCheckoutDay,
    checkoutMinute: view.checkoutMinute,
    nights: view.nights,
    priceFen: view.priceFen,
    expectedElapsedMinutes: time.elapsedMinutes,
    expectedRevision: JSON.stringify(ledger),
  };
}

export function confirmApartmentRenewal(
  scope: ApartmentLeaseScope,
  input: unknown,
  clock: unknown,
  quote: ApartmentRenewalQuote,
) {
  const current = snapshot(scope, input, clock);
  if (!current || !quote) return { ok: false, reason: "invalid" } as const;
  if (current.leases.has(quote.id))
    return { ok: false, reason: "duplicate" } as const;
  const expected = quoteApartmentRenewal(scope, current.ledger, current.time);
  if (
    !expected ||
    expected.id !== quote.id ||
    expected.activeLeaseId !== quote.activeLeaseId ||
    expected.startDay !== quote.startDay ||
    expected.checkoutDay !== quote.checkoutDay ||
    expected.checkoutMinute !== quote.checkoutMinute ||
    expected.nights !== quote.nights ||
    expected.priceFen !== quote.priceFen ||
    expected.expectedElapsedMinutes !== quote.expectedElapsedMinutes ||
    expected.expectedRevision !== quote.expectedRevision
  )
    return { ok: false, reason: "changed" } as const;
  return transactInventory(current.ledger, {
    id: expected.id,
    type: "debit",
    fen: expected.priceFen,
  });
}

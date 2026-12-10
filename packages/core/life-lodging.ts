import {
  readInventory,
  transactInventory,
  type InventoryResult,
  type InventoryState,
} from "./inventory.ts";
import {
  advanceLifeClock,
  decodeLifeClock,
  LIFE_MINUTES_PER_DAY,
  readLifeCalendar,
  type LifeClock,
} from "./life-clock.ts";

/** The hotel is a temporary stay. This price is fictional in-game CNY. */
export const lifeLodgingPriceFen = 500;
export const lifeLodgingTarget = {
  hotel: "hotel",
  desk: "front-desk",
  room: "hotel-guest-room",
  bed: "guest-room-bed",
} as const;
const checkoutMinute = 12 * 60;
const restMinute = 8 * 60;
const idForDay = (day: number) => `life-expense-hotel-night-d${day}`;

export type LifeLodgingOffer = Readonly<{
  orderId: string;
  day: number;
  expectedRevision: number;
  priceFen: typeof lifeLodgingPriceFen;
}>;

export type LifeLodgingStay = Readonly<{
  orderId: string;
  bookedDay: number;
  checkoutDay: number;
  checkoutMinuteOfDay: number;
  amountFen: typeof lifeLodgingPriceFen;
}>;

export type LifeLodgingResult =
  | { ok: true; state: InventoryState; stay: LifeLodgingStay }
  | {
      ok: false;
      reason:
        | Extract<InventoryResult, { ok: false }>["reason"]
        | "changed"
        | "active-stay";
    };

function parseContext(context: unknown): Record<string, unknown> | undefined {
  if (!context || typeof context !== "object" || Array.isArray(context)) return;
  const scope = context as Record<string, unknown>;
  if (
    !["mode", "destination", "world"].every((key) =>
      Object.hasOwn(scope, key),
    ) ||
    scope.mode !== "life" ||
    scope.destination !== "china" ||
    (scope.world !== lifeLodgingTarget.hotel &&
      scope.world !== lifeLodgingTarget.room)
  )
    return;
  return scope;
}

function atDesk(scope: Record<string, unknown>) {
  return (
    scope.world === lifeLodgingTarget.hotel &&
    Object.hasOwn(scope, "entity") &&
    scope.entity === lifeLodgingTarget.desk
  );
}

function walletState(inventory: unknown) {
  const state = readInventory(inventory, "beijing");
  return state?.openingFen === 0 ? state : undefined;
}

function lodgingStay(day: number): LifeLodgingStay {
  return {
    orderId: idForDay(day),
    bookedDay: day,
    checkoutDay: day + 1,
    checkoutMinuteOfDay: checkoutMinute,
    amountFen: lifeLodgingPriceFen,
  };
}

function activeStay(inventory: InventoryState, clock: LifeClock) {
  const { day, minuteOfDay } = readLifeCalendar(clock);
  const priorNight =
    day > 1 && minuteOfDay < checkoutMinute ? idForDay(day - 1) : undefined;
  const today = idForDay(day);
  const entry = inventory.wallet.find(
    ({ id, deltaFen }) =>
      deltaFen === -lifeLodgingPriceFen && (id === today || id === priorNight),
  );
  return entry ? lodgingStay(entry.id === today ? day : day - 1) : undefined;
}

function canComputeCheckout(clock: LifeClock) {
  const { minuteOfDay } = readLifeCalendar(clock);
  const dayStart = clock.elapsedMinutes - minuteOfDay;
  return (
    dayStart <= Number.MAX_SAFE_INTEGER - LIFE_MINUTES_PER_DAY - checkoutMinute
  );
}

/** Read the paid stay from the ledger; changing rooms doesn't bill or renew it. */
export function readLifeLodging(
  context: unknown,
  inventory: unknown,
  clockInput: unknown,
): LifeLodgingStay | undefined {
  const state = parseContext(context) && walletState(inventory);
  const clock = decodeLifeClock(clockInput);
  return state && clock ? activeStay(state, clock) : undefined;
}

/** Show a one-night price without writing or creating a reservation. */
export function getLifeLodgingOffer(
  context: unknown,
  inventory: unknown,
  clockInput: unknown,
): LifeLodgingOffer | undefined {
  const scope = parseContext(context);
  const state = scope && atDesk(scope) && walletState(inventory);
  const clock = decodeLifeClock(clockInput);
  if (
    !state ||
    !clock ||
    !canComputeCheckout(clock) ||
    activeStay(state, clock)
  )
    return;
  const { day } = readLifeCalendar(clock);
  return {
    orderId: idForDay(day),
    day,
    expectedRevision: state.applied.length,
    priceFen: lifeLodgingPriceFen,
  };
}

/**
 * Price and occurrence are internal to the game. The caller must persist only
 * a successful explicit confirmation under its existing Life wallet lock.
 */
export function confirmLifeLodging(
  context: unknown,
  inventory: unknown,
  clockInput: unknown,
  offer: unknown,
): LifeLodgingResult {
  const scope = parseContext(context);
  const state = scope && atDesk(scope) && walletState(inventory);
  const clock = decodeLifeClock(clockInput);
  if (
    !state ||
    !clock ||
    !offer ||
    typeof offer !== "object" ||
    Array.isArray(offer) ||
    !canComputeCheckout(clock)
  )
    return { ok: false, reason: "invalid" };
  if (
    !["day", "orderId", "expectedRevision", "priceFen"].every((key) =>
      Object.hasOwn(offer, key),
    )
  )
    return { ok: false, reason: "invalid" };
  const input = offer as Record<string, unknown>;
  if (
    typeof input.day !== "number" ||
    !Number.isSafeInteger(input.day) ||
    input.day < 1 ||
    input.orderId !== idForDay(input.day) ||
    typeof input.expectedRevision !== "number" ||
    !Number.isSafeInteger(input.expectedRevision) ||
    input.expectedRevision < 0 ||
    input.priceFen !== lifeLodgingPriceFen
  )
    return { ok: false, reason: "invalid" };
  const orderId = idForDay(input.day);
  if (state.applied.includes(orderId))
    return { ok: false, reason: "duplicate" };
  if (
    input.day !== readLifeCalendar(clock).day ||
    input.expectedRevision !== state.applied.length
  )
    return { ok: false, reason: "changed" };
  if (activeStay(state, clock)) return { ok: false, reason: "active-stay" };

  const paid = transactInventory(state, {
    id: orderId,
    type: "debit",
    fen: lifeLodgingPriceFen,
  });
  return paid.ok
    ? { ok: true, state: paid.state, stay: lodgingStay(input.day) }
    : paid;
}

/**
 * Preview a clock update to 08:00 after the paid night. No fee, state mutation,
 * teleport or room gate. The caller must apply this with the existing clock CAS.
 */
export function getLifeLodgingRest(
  context: unknown,
  inventory: unknown,
  clockInput: unknown,
): LifeClock | undefined {
  const scope = parseContext(context);
  const state =
    scope &&
    scope.world === lifeLodgingTarget.room &&
    Object.hasOwn(scope, "entity") &&
    scope.entity === lifeLodgingTarget.bed &&
    walletState(inventory);
  const clock = decodeLifeClock(clockInput);
  if (!state || !clock) return;
  const stay = activeStay(state, clock);
  if (!stay) return;
  const target = stay.bookedDay * LIFE_MINUTES_PER_DAY + restMinute;
  if (!Number.isSafeInteger(target) || target <= clock.elapsedMinutes) return;
  return advanceLifeClock(clock, target - clock.elapsedMinutes);
}

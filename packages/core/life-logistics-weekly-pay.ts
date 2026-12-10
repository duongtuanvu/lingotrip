import { readInventory, type InventoryState } from "./inventory.ts";
import {
  createLifeClock,
  decodeLifeClock,
  LIFE_MINUTES_PER_DAY,
  readLifeCalendar,
  type LifeClock,
} from "./life-clock.ts";
import { logisticsDay, type LogisticsContext } from "./life-logistics-shift.ts";
import { checkLifeSavingsReserve } from "./life-savings.ts";
import { readLifeSchedule } from "./life-schedule.ts";
import { postLifeWalletEntry } from "./life-wallet.ts";

export const LOGISTICS_WEEKLY_PAY_WAGE_FEN = 600;

export type LogisticsWeeklyPayQuote = Readonly<{
  week: number;
  days: readonly number[];
  amountFen: number;
  expectedElapsedMinutes: number;
  expectedRevision: string;
  expectedEarnedDays: readonly number[];
}>;

const wagePrefix = /^life-wage-logistics-day(?:-|$)/u;
const receipt = /^life-wage-logistics-day-([1-9][0-9]{0,12})$/u;
const shiftId = (day: number) => `logistics-day-${day}`;
const validScope = (scope: LogisticsContext) =>
  scope?.destination === "china" &&
  scope.world === "market" &&
  scope.role === "logistics";

function shiftWeek(scope: LogisticsContext, day: number, clock: LifeClock) {
  if (
    !Number.isSafeInteger(day) ||
    day < 1 ||
    day > readLifeCalendar(clock).day
  )
    return;
  const midnight = (day - 1) * LIFE_MINUTES_PER_DAY;
  const schedule = readLifeSchedule("logistics", createLifeClock(midnight));
  if (!schedule.today) return;
  const start = midnight + schedule.today.startMinuteOfDay;
  if (start > clock.elapsedMinutes) return;
  const workingTime = createLifeClock(start);
  if (logisticsDay(scope, workingTime) !== day) return;
  return readLifeCalendar(workingTime).week;
}

function prepare(
  scope: LogisticsContext,
  inventory: InventoryState,
  clock: unknown,
  earnedDays: readonly number[] | undefined,
) {
  const time = decodeLifeClock(clock);
  const ledger = readInventory(inventory, "beijing");
  if (
    !validScope(scope) ||
    !time ||
    !ledger ||
    ledger.openingFen !== 0 ||
    !Array.isArray(earnedDays) ||
    earnedDays.length > 180
  )
    return { state: "invalid" } as const;
  const currentWeek = readLifeCalendar(time).week;
  const paid = new Set<number>();
  const rows = new Set<string>();
  for (const row of ledger.wallet) {
    if (!wagePrefix.test(row.id)) continue;
    const match = receipt.exec(row.id);
    const day = Number(match?.[1]);
    if (
      !match ||
      row.deltaFen !== LOGISTICS_WEEKLY_PAY_WAGE_FEN ||
      !shiftWeek(scope, day, time)
    )
      return { state: "invalid" } as const;
    paid.add(day);
    rows.add(row.id);
  }
  if (ledger.applied.some((id) => wagePrefix.test(id) && !rows.has(id)))
    return { state: "invalid" } as const;
  let week = 0;
  let previousDay = 0;
  const days: number[] = [];
  for (const day of earnedDays) {
    const ordinal = shiftWeek(scope, day, time);
    if (!ordinal || day <= previousDay) return { state: "invalid" } as const;
    previousDay = day;
    if (paid.has(day) || ordinal >= currentWeek) continue;
    if (!week) week = ordinal;
    if (ordinal === week) days.push(day);
  }
  if (!days.length) return { state: "none" } as const;
  let next = ledger;
  for (const day of days) {
    const result = postLifeWalletEntry("china", next, {
      kind: "wage",
      shiftId: shiftId(day),
      amountFen: LOGISTICS_WEEKLY_PAY_WAGE_FEN,
    });
    if (!result.ok) return { state: "capacity" } as const;
    next = result.state;
  }
  const reserve = checkLifeSavingsReserve(next);
  if (!reserve.ok) return { state: reserve.reason } as const;
  const quote: LogisticsWeeklyPayQuote = {
    week,
    days,
    amountFen: days.length * LOGISTICS_WEEKLY_PAY_WAGE_FEN,
    expectedElapsedMinutes: time.elapsedMinutes,
    expectedRevision: JSON.stringify(ledger),
    expectedEarnedDays: [...earnedDays],
  };
  return { state: "ready", quote, next } as const;
}

export function quoteLogisticsWeeklyPay(
  scope: LogisticsContext,
  inventory: InventoryState,
  clock: unknown,
  earnedDays: readonly number[] | undefined,
) {
  const result = prepare(scope, inventory, clock, earnedDays);
  return result.state === "ready"
    ? ({ state: result.state, quote: result.quote } as const)
    : result;
}

function sameDays(left: readonly number[], right: readonly number[]) {
  return (
    Array.isArray(right) &&
    left.length === right.length &&
    left.every((day, i) => day === right[i])
  );
}

export function applyLogisticsWeeklyPay(
  scope: LogisticsContext,
  inventory: InventoryState,
  clock: unknown,
  earnedDays: readonly number[] | undefined,
  quote: LogisticsWeeklyPayQuote,
) {
  const result = prepare(scope, inventory, clock, earnedDays);
  if (result.state !== "ready" || !quote)
    return {
      ok: false,
      reason:
        result.state === "invalid" || result.state === "capacity"
          ? result.state
          : "changed",
    } as const;
  const expected = result.quote;
  if (
    expected.week !== quote.week ||
    expected.amountFen !== quote.amountFen ||
    expected.expectedElapsedMinutes !== quote.expectedElapsedMinutes ||
    expected.expectedRevision !== quote.expectedRevision ||
    !sameDays(expected.days, quote.days) ||
    !sameDays(expected.expectedEarnedDays, quote.expectedEarnedDays)
  )
    return { ok: false, reason: "changed" } as const;
  return { ok: true, state: result.next, days: expected.days } as const;
}

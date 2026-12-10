import {
  createLifeClock,
  LIFE_MINUTES_PER_DAY,
  readLifeCalendar,
  type LifeClock,
} from "../../../packages/core/life-clock.ts";
import { readLifeSchedule } from "../../../packages/core/life-schedule.ts";
import {
  advanceLogistics,
  decodeLogisticsRecord,
  logisticsDay,
  logisticsTargets,
  newLogisticsProduct,
  type LogisticsAction,
  type LogisticsContext,
  type LogisticsRecord,
} from "../../../packages/core/life-logistics-shift.ts";
import {
  LOGISTICS_WEEKLY_PAY_WAGE_FEN,
  quoteLogisticsWeeklyPay,
  type LogisticsWeeklyPayQuote,
} from "../../../packages/core/life-logistics-weekly-pay.ts";
import { distance } from "../../../packages/core/world.ts";
import type { LifeSunBirthdayPresence } from "./life-sun-birthday.ts";
import { lifeClockStorageKey, loadLifeClock } from "./life-clock-storage.ts";

import {
  emptyLifeWallet,
  loadLifeWallet,
  writeLifeLogisticsWeeklyPay,
  writeLifeWallet,
  type LifeWalletWrite,
} from "./life-wallet-storage.ts";

type IO = Pick<Storage, "getItem" | "setItem">;
// Keep the legacy lock name for existing tabs; they must not overwrite receipts.
export const legacyLogisticsKey = "lingotrip:life:career:logistics:v1:china";
export const logisticsKey = "lingotrip:life:career:logistics:v2:china";
type Result =
  | ReturnType<typeof advanceLogistics>
  | { state: "unavailable" | "wage-capacity" };
const maxPending = 180;
export const logisticsWageFen = LOGISTICS_WEEKLY_PAY_WAGE_FEN;
export const logisticsWageLabel = `${logisticsWageFen / 100} CNY`;
const shiftId = (day: number) => `logistics-day-${day}`;
const journalId = (day: number) => `life-wage-${shiftId(day)}`;
type Payable = Readonly<{ paidShift: boolean; earnedDays: number[] }>;
type SavedShift = LogisticsRecord & Payable;
const supported = (scope: LogisticsContext) =>
  scope.destination === "china" &&
  scope.world === "market" &&
  scope.role === "logistics";
const marketWallet = { destination: "china", world: "market" } as const;
export function readLogisticsClock(scope: LogisticsContext, io: IO) {
  if (scope.destination !== "china") return;
  const record = loadLifeClock(
    { destination: "china", world: scope.world },
    io,
  );
  return record.state === "saved"
    ? record.clock
    : record.state === "empty"
      ? createLifeClock(480)
      : undefined;
}
function read(io: Pick<IO, "getItem">): SavedShift | null | undefined {
  const active = io.getItem(logisticsKey);
  const raw = active ?? io.getItem(legacyLogisticsKey);
  if (raw === null) return null;
  try {
    const value = JSON.parse(raw);
    if (value?.version !== (active === null ? 1 : 2)) return;
    const shift = decodeLogisticsRecord({ ...value, version: 1 });
    if (!shift) return;
    // H01–H03 saves, even in-progress ones, never qualify for a new wage.
    if (active === null) return { ...shift, paidShift: false, earnedDays: [] };
    if (
      typeof value.paidShift !== "boolean" ||
      !Array.isArray(value.earnedDays) ||
      value.earnedDays.length > maxPending ||
      value.earnedDays.some(
        (day: number, index: number, days: number[]) =>
          !Number.isSafeInteger(day) ||
          day < 1 ||
          day > shift.day ||
          (index > 0 && day <= days[index - 1]) ||
          (day === shift.day &&
            (!value.paidShift || shift.phase !== "handed-off")),
      )
    )
      return;
    return {
      ...shift,
      paidShift: value.paidShift,
      earnedDays: value.earnedDays,
    };
  } catch {
    return undefined;
  }
}

export type LogisticsDeparture =
  | "clear"
  | "unfinished-shift"
  | "unpaid"
  | "unavailable";

const departureScope = { ...marketWallet, role: "logistics" } as const;
const wageNamespace = /^life-wage-logistics-day(?:-|$)/u;
const wageReceipt = /^life-wage-logistics-day-([1-9][0-9]{0,12})$/u;

function validShiftDate(day: number, current: LifeClock, today: number) {
  if (!Number.isSafeInteger(day) || day < 1 || day > today) return false;
  const startOfDay = (day - 1) * LIFE_MINUTES_PER_DAY;
  const { today: shift } = readLifeSchedule(
    "logistics",
    createLifeClock(startOfDay),
  );
  if (!shift) return false;
  const start = startOfDay + shift.startMinuteOfDay;
  return (
    start <= current.elapsedMinutes &&
    logisticsDay(departureScope, createLifeClock(start)) === day
  );
}

/** Decide whether leaving this role would strand genuine work or earned wages.
 * The caller deciding a role switch holds the normal clock and career locks.
 */
export function inspectLogisticsDeparture(
  io: Pick<IO, "getItem">,
): LogisticsDeparture {
  try {
    const readOnly: IO = {
      getItem: (key) => io.getItem(key),
      setItem: () => {
        throw new Error("Cannot write during logistics inspection");
      },
    };
    const shift = read(readOnly);
    const time = readLogisticsClock(departureScope, readOnly);
    const wallet = loadLifeWallet(marketWallet, readOnly);
    if (
      shift === undefined ||
      !time ||
      (wallet.state !== "saved" && wallet.state !== "empty")
    )
      return "unavailable";
    const { day } = readLifeCalendar(time);
    if (shift && !validShiftDate(shift.day, time, day)) return "unavailable";
    if (shift?.earnedDays.some((earned) => !validShiftDate(earned, time, day)))
      return "unavailable";

    const receipts = new Set<string>();
    if (wallet.state === "saved") {
      for (const row of wallet.inventory.wallet) {
        if (!wageNamespace.test(row.id)) continue;
        const match = wageReceipt.exec(row.id);
        if (
          !match ||
          row.deltaFen !== logisticsWageFen ||
          !validShiftDate(Number(match[1]), time, day)
        )
          return "unavailable";
        receipts.add(row.id);
      }
      if (
        wallet.inventory.applied.some(
          (id) => wageNamespace.test(id) && !receipts.has(id),
        )
      )
        return "unavailable";
    }

    if (
      shift &&
      shift.day === logisticsDay(departureScope, time) &&
      shift.phase !== "handed-off"
    )
      return "unfinished-shift";
    if (shift?.earnedDays.some((earned) => !receipts.has(journalId(earned))))
      return "unpaid";
    return "clear";
  } catch {
    return "unavailable";
  }
}

export function nextLogisticsWage(scope: LogisticsContext, io: IO) {
  if (!supported(scope)) return;
  try {
    const shift = read(io);
    const wallet = loadLifeWallet(marketWallet, io);
    return shift?.earnedDays.find(
      (day) =>
        wallet.state !== "saved" ||
        !wallet.inventory.applied.includes(journalId(day)),
    );
  } catch {
    return;
  }
}

type WeeklyPayScope = LogisticsContext & Readonly<{ preview: boolean }>;

export function inspectLogisticsWeeklyPay(scope: WeeklyPayScope, io: IO) {
  if (!supported(scope) || scope.preview !== true)
    return { state: "invalid" } as const;
  try {
    const shift = read(io);
    const clock = loadLifeClock(marketWallet, io);
    const wallet = loadLifeWallet(marketWallet, io);
    if (
      shift === undefined ||
      (clock.state !== "saved" && clock.state !== "empty") ||
      (wallet.state !== "saved" && wallet.state !== "empty")
    )
      return { state: "invalid" } as const;
    if (clock.state === "empty") return { state: "none" } as const;
    if (clock.state !== "saved") return { state: "invalid" } as const;
    return quoteLogisticsWeeklyPay(
      scope,
      wallet.state === "saved" ? wallet.inventory : emptyLifeWallet(),
      clock.clock,
      shift?.earnedDays ?? [],
    );
  } catch {
    return { state: "invalid" } as const;
  }
}

export type LifeLogisticsWeeklyPayPresence = LifeSunBirthdayPresence;

function atLivePayDesk(
  sceneEpoch: number,
  live: LifeLogisticsWeeklyPayPresence | undefined,
) {
  return (
    !!live &&
    live.sceneEpoch === sceneEpoch &&
    live.mode === "life" &&
    live.destination === "china" &&
    live.world === logisticsTargets.world &&
    live.role === "logistics" &&
    live.preview === true &&
    live.active === true &&
    live.layered === true &&
    live.navigating === false &&
    live.target?.id === logisticsTargets.npc &&
    live.target.visible === true &&
    live.target.settled === true &&
    !!live.player &&
    !!live.approach &&
    distance(live.player, live.approach) <= 0.42 &&
    distance(live.player, live.target) <= 1.24 &&
    distance(live.approach, live.target) <= 1.15
  );
}

export async function claimLogisticsWeeklyPay(
  scope: WeeklyPayScope,
  input: Readonly<{
    quote: LogisticsWeeklyPayQuote;
    sceneEpoch: number;
    getPresence: () => LifeLogisticsWeeklyPayPresence | undefined;
  }>,
  io: IO,
  locks: Pick<LockManager, "request"> | undefined,
  canApply?: () => boolean,
): Promise<LifeWalletWrite> {
  if (
    !supported(scope) ||
    scope.preview !== true ||
    !input?.quote ||
    !Number.isSafeInteger(input.sceneEpoch) ||
    input.sceneEpoch < 0 ||
    !Array.isArray(input.quote.days) ||
    !Array.isArray(input.quote.expectedEarnedDays)
  )
    return { state: "invalid" };
  const clockKey = lifeClockStorageKey(marketWallet);
  if (!locks || !clockKey) return { state: "unavailable" };
  const { sceneEpoch, getPresence } = input;
  const quote = {
    ...input.quote,
    days: [...input.quote.days],
    expectedEarnedDays: [...input.quote.expectedEarnedDays],
  };
  try {
    if (!atLivePayDesk(sceneEpoch, getPresence())) return { state: "changed" };
    return await locks.request(clockKey, () =>
      locks.request(legacyLogisticsKey, async () => {
        let earned: SavedShift | undefined;
        const posted = await writeLifeLogisticsWeeklyPay(
          scope,
          quote,
          () => {
            if (
              canApply?.() === false ||
              !atLivePayDesk(sceneEpoch, getPresence())
            )
              return;
            const clock = loadLifeClock(marketWallet, io);
            const shift = read(io);
            if (clock.state !== "saved" || !shift) return;
            earned = shift;
            return { clock: clock.clock, earnedDays: shift.earnedDays };
          },
          io,
          locks,
        );
        if (posted.state === "saved" && earned) {
          // Per-day wallet entries are authoritative even if cleanup fails.
          try {
            io.setItem(
              logisticsKey,
              JSON.stringify({
                ...earned,
                version: 2,
                earnedDays: earned.earnedDays.filter(
                  (day) => !quote.days.includes(day),
                ),
              }),
            );
          } catch {
            // A confirmed credit is still successful.
          }
        }
        return posted;
      }),
    );
  } catch {
    return { state: "unavailable" };
  }
}

export async function claimLogisticsWage(
  scope: LogisticsContext,
  day: number,
  io: IO,
  locks: Pick<LockManager, "request"> | undefined,
  canApply?: () => boolean,
): Promise<"paid" | "missing" | "unavailable"> {
  if (!supported(scope)) return "missing";
  if (!locks) return "unavailable";
  try {
    return await locks.request(legacyLogisticsKey, async () => {
      if (canApply?.() === false) return "unavailable";
      const shift = read(io);
      if (!shift?.earnedDays.includes(day)) return "missing";
      let wallet = loadLifeWallet(marketWallet, io);
      if (wallet.state === "empty") {
        // Only the explicit claim can create a wallet; its opening balance is zero.
        await writeLifeWallet(marketWallet, { kind: "initialize" }, io, locks);
        wallet = loadLifeWallet(marketWallet, io);
      }
      if (wallet.state !== "saved") return "unavailable";
      if (!wallet.inventory.applied.includes(journalId(day))) {
        const posted = await writeLifeWallet(
          marketWallet,
          {
            kind: "transact",
            expectedRevision: wallet.revision,
            entry: {
              kind: "wage",
              shiftId: shiftId(day),
              amountFen: logisticsWageFen,
            },
          },
          io,
          locks,
        );
        if (posted.state !== "saved") return "unavailable";
      }
      // The wallet journal is authoritative. If cleanup fails, another click
      // observes the same journal ID rather than generating another credit.
      try {
        io.setItem(
          logisticsKey,
          JSON.stringify({
            ...shift,
            version: 2,
            earnedDays: shift.earnedDays.filter((earned) => earned !== day),
          }),
        );
      } catch {
        // The confirmed balance must not be reported as a failed credit.
      }
      return "paid";
    });
  } catch {
    return "unavailable";
  }
}

export function inspectLogistics(scope: LogisticsContext, io: IO) {
  const day = logisticsDay(scope, readLogisticsClock(scope, io));
  if (!day) return { state: "closed" } as const;
  try {
    const record = read(io);
    if (record === undefined || (record && record.day > day))
      return { state: "unavailable" } as const;
    return {
      state: "open",
      day,
      phase: record?.day === day ? record.phase : undefined,
      product:
        record?.day === day
          ? (record.product ?? "salt")
          : newLogisticsProduct(day),
    } as const;
  } catch {
    return { state: "unavailable" } as const;
  }
}

export async function applyLogistics(
  scope: LogisticsContext,
  action: LogisticsAction,
  expectedDay: number,
  io: IO,
  locks: Pick<LockManager, "request"> | undefined,
  canApply?: () => boolean,
): Promise<Result> {
  if (
    scope.destination !== "china" ||
    scope.world !== "market" ||
    scope.role !== "logistics"
  )
    return { state: "closed" };
  const clockKey = lifeClockStorageKey({
    destination: "china",
    world: scope.world,
  });
  if (!clockKey || !locks) return { state: "unavailable" };
  try {
    return await locks.request(clockKey, () =>
      locks.request(legacyLogisticsKey, () => {
        if (canApply?.() === false) return { state: "unavailable" } as const;
        const time = readLogisticsClock(scope, io);
        if (logisticsDay(scope, time) !== expectedDay)
          return { state: "closed" } as const;
        const prev = read(io);
        if (prev === undefined) return { state: "unavailable" } as const;
        const result = advanceLogistics(scope, time, prev, action);
        if (result.state === "saved") {
          const paidShift =
            action.type === "accept" || Boolean(prev?.paidShift);
          const wallet = loadLifeWallet(marketWallet, io);
          const earnedDays = (prev?.earnedDays ?? []).filter(
            (day) =>
              wallet.state !== "saved" ||
              !wallet.inventory.applied.includes(journalId(day)),
          );
          if (paidShift && action.type === "handoff") {
            if (earnedDays.length >= maxPending)
              return { state: "wage-capacity" } as const;
            earnedDays.push(expectedDay);
          }
          // Both changes share a single write: no partial completion without its receipt.
          io.setItem(
            logisticsKey,
            JSON.stringify({
              ...result.record,
              version: 2,
              paidShift,
              earnedDays,
            }),
          );
        }
        return result;
      }),
    );
  } catch {
    return { state: "unavailable" };
  }
}

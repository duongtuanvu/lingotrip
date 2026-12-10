import { createLifeClock } from "../../../packages/core/life-clock.ts";
import {
  advanceLogistics,
  decodeLogisticsRecord,
  logisticsDay,
  newLogisticsProduct,
  type LogisticsAction,
  type LogisticsContext,
  type LogisticsRecord,
} from "../../../packages/core/life-logistics-shift.ts";
import { lifeClockStorageKey, loadLifeClock } from "./life-clock-storage.ts";

import { loadLifeWallet, writeLifeWallet } from "./life-wallet-storage.ts";

type IO = Pick<Storage, "getItem" | "setItem">;
// Keep the legacy lock name for existing tabs; they must not overwrite receipts.
export const legacyLogisticsKey = "lingotrip:life:career:logistics:v1:china";
export const logisticsKey = "lingotrip:life:career:logistics:v2:china";
type Result =
  | ReturnType<typeof advanceLogistics>
  | { state: "unavailable" | "wage-capacity" };
const maxPending = 180;
export const logisticsWageFen = 600;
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
function clockFor(scope: LogisticsContext, io: IO) {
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
function read(io: IO): SavedShift | null | undefined {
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

export async function claimLogisticsWage(
  scope: LogisticsContext,
  day: number,
  io: IO,
  locks: Pick<LockManager, "request"> | undefined,
): Promise<"paid" | "missing" | "unavailable"> {
  if (!supported(scope)) return "missing";
  if (!locks) return "unavailable";
  try {
    return await locks.request(legacyLogisticsKey, async () => {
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
  const day = logisticsDay(scope, clockFor(scope, io));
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
        const time = clockFor(scope, io);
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

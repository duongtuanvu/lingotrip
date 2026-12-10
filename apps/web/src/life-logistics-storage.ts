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

type IO = Pick<Storage, "getItem" | "setItem">;
export const logisticsKey = "lingotrip:life:career:logistics:v1:china";
type Result = ReturnType<typeof advanceLogistics> | { state: "unavailable" };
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
function read(io: IO): LogisticsRecord | null | undefined {
  const raw = io.getItem(logisticsKey);
  if (raw === null) return null;
  try {
    return decodeLogisticsRecord(JSON.parse(raw));
  } catch {
    return undefined;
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
      locks.request(logisticsKey, () => {
        const time = clockFor(scope, io);
        if (logisticsDay(scope, time) !== expectedDay)
          return { state: "closed" } as const;
        const prev = read(io);
        if (prev === undefined) return { state: "unavailable" } as const;
        const result = advanceLogistics(scope, time, prev, action);
        if (result.state === "saved")
          io.setItem(logisticsKey, JSON.stringify(result.record));
        return result;
      }),
    );
  } catch {
    return { state: "unavailable" };
  }
}

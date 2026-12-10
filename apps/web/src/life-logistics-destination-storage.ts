import { createLifeClock } from "../../../packages/core/life-clock.ts";
import {
  advanceLogisticsDestination,
  readLogisticsDestination,
  type LogisticsDestinationAction,
} from "../../../packages/core/life-logistics-destination.ts";
import type { LogisticsContext } from "../../../packages/core/life-logistics-shift.ts";
import { lifeClockStorageKey, loadLifeClock } from "./life-clock-storage.ts";
import {
  exceptionKey,
  inspectLogisticsException,
} from "./life-logistics-exception.ts";

export const logisticsDestinationKey =
  "lingotrip:life:career:v1:china:dispatch-destination";
type IO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;

function load(scope: LogisticsContext, io: IO) {
  const clock = loadLifeClock({ destination: "china", world: scope.world }, io);
  if (clock.state === "invalid" || clock.state === "unavailable")
    throw new Error("Life clock unavailable");
  const raw = io.getItem(logisticsDestinationKey);
  return {
    clock: clock.state === "saved" ? clock.clock : createLifeClock(480),
    approved: inspectLogisticsException(scope, io) === "approved",
    ticket: raw === null ? null : (JSON.parse(raw) as unknown),
  };
}

export function inspectLogisticsDestination(scope: LogisticsContext, io: IO) {
  if (
    scope.destination !== "china" ||
    scope.world !== "market" ||
    scope.role !== "logistics"
  )
    return { state: "closed" } as const;
  try {
    const { clock, approved, ticket } = load(scope, io);
    return readLogisticsDestination(scope, clock, approved, ticket);
  } catch {
    return { state: "unavailable" } as const;
  }
}

export async function writeLogisticsDestination(
  scope: LogisticsContext,
  day: number,
  action: LogisticsDestinationAction,
  io: IO,
  locks: Locks | undefined,
) {
  if (
    scope.destination !== "china" ||
    scope.world !== "market" ||
    scope.role !== "logistics"
  )
    return { state: "closed" } as const;
  const clockKey = lifeClockStorageKey({
    destination: "china",
    world: scope.world,
  });
  if (!locks || !clockKey) return { state: "unavailable" } as const;
  try {
    return await locks.request(clockKey, () =>
      locks.request(exceptionKey, () =>
        locks.request(logisticsDestinationKey, () => {
          const { clock, approved, ticket } = load(scope, io);
          const result = advanceLogisticsDestination(
            scope,
            clock,
            approved,
            day,
            ticket,
            action,
          );
          if (result.state === "saved")
            io.setItem(logisticsDestinationKey, JSON.stringify(result.value));
          return result;
        }),
      ),
    );
  } catch {
    return { state: "unavailable" } as const;
  }
}

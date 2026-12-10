import {
  createLifeClock,
  readLifeCalendar,
} from "../../../packages/core/life-clock.ts";
import {
  advanceLogisticsDestination,
  decodeLogisticsDestinationTicket,
  readLogisticsDestination,
  type LogisticsDestinationAction,
  type LogisticsDestinationTicket,
} from "../../../packages/core/life-logistics-destination.ts";
import {
  logisticsDay,
  type LogisticsContext,
} from "../../../packages/core/life-logistics-shift.ts";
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

/**
 * Journal view of the persisted ticket, independent of whether actions are
 * currently possible. This does not make H16's interactive shift gate weaker.
 */
export function inspectLogisticsDestinationHistory(
  scope: LogisticsContext,
  source: Pick<Storage, "getItem">,
):
  | { state: "closed" | "locked" | "unavailable" }
  | { state: "unstarted"; activeShift: boolean }
  | {
      state: "saved";
      activeShift: boolean;
      ticket: LogisticsDestinationTicket;
    } {
  if (
    scope.destination !== "china" ||
    scope.world !== "market" ||
    scope.role !== "logistics"
  )
    return { state: "closed" };
  const reads = new Map<string, string | null>();
  let readFailed = false;
  const io: IO = {
    getItem(key) {
      if (!reads.has(key)) {
        try {
          reads.set(key, source.getItem(key));
        } catch (error) {
          readFailed = true;
          throw error;
        }
      }
      return reads.get(key) ?? null;
    },
    setItem() {
      throw new Error("Dispatch ticket history is read-only");
    },
  };

  try {
    const loaded = loadLifeClock(
      { destination: "china", world: scope.world },
      io,
    );
    if (loaded.state !== "saved" && loaded.state !== "empty")
      return { state: "unavailable" };
    const clock =
      loaded.state === "saved" ? loaded.clock : createLifeClock(480);
    const raw = io.getItem(logisticsDestinationKey);
    const approved = inspectLogisticsException(scope, io) === "approved";
    if (readFailed) return { state: "unavailable" };
    if (!approved)
      return raw === null ? { state: "locked" } : { state: "unavailable" };
    const activeShift = logisticsDay(scope, clock) !== undefined;
    if (raw === null) return { state: "unstarted", activeShift };
    const ticket = decodeLogisticsDestinationTicket(JSON.parse(raw));
    if (!ticket || ticket.startedDay > readLifeCalendar(clock).day)
      return { state: "unavailable" };
    return { state: "saved", activeShift, ticket };
  } catch {
    return { state: "unavailable" };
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

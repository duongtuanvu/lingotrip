import { createLifeClock } from "../../../packages/core/life-clock.ts";
import {
  advanceRetailRefusal,
  decodeRetailRefusal,
  type RetailRefusalAction,
} from "../../../packages/core/life-retail-refusal.ts";
import {
  decodeRetailSubstitute,
  retailDay,
  retailTargets,
  type RetailContext,
} from "../../../packages/core/life-retail.ts";
import { lifeClockStorageKey, loadLifeClock } from "./life-clock-storage.ts";
import { retailKey, retailSubstituteKey } from "./life-retail-storage.ts";

export type RetailRefusalScope = RetailContext & { mode: "life" };
type IO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
export const retailRefusalKey = "lingotrip:life:career:retail:v1:refusal:china";

function applies(scope: RetailRefusalScope) {
  return (
    scope.mode === "life" &&
    scope.destination === "china" &&
    scope.world === retailTargets.world &&
    scope.role === "retail"
  );
}
function readJson(key: string, io: Pick<IO, "getItem">): unknown {
  const raw = io.getItem(key);
  return raw === null ? null : JSON.parse(raw);
}

export function readRetailRefusal(scope: RetailRefusalScope, io: IO) {
  if (!applies(scope)) return { state: "closed" } as const;
  try {
    const snapshot = loadLifeClock(
      { destination: "china", world: scope.world },
      io,
    );
    const clock =
      snapshot.state === "saved"
        ? snapshot.clock
        : snapshot.state === "empty"
          ? createLifeClock(8 * 60)
          : undefined;
    if (!clock) return { state: "unavailable" } as const;
    const day = retailDay(scope, clock);
    if (day === undefined) return { state: "closed" } as const;
    const original = readJson(retailSubstituteKey, io);
    if (original === null) return { state: "prerequisite" } as const;
    const ticket = decodeRetailSubstitute(original);
    if (!ticket || ticket.startedDay > day)
      return { state: "unavailable" } as const;
    if (ticket.stage !== "handed-over")
      return { state: "prerequisite" } as const;
    const input = readJson(retailRefusalKey, io);
    const record = input === null ? null : decodeRetailRefusal(input);
    if (
      record === undefined ||
      (record && (record.day > day || record.day < ticket.startedDay))
    )
      return { state: "unavailable" } as const;
    return {
      state: "ready",
      clock,
      day,
      ticket,
      record,
      stage:
        record?.stage === "closed-no-sale" || record?.day === day
          ? record.stage
          : undefined,
    } as const;
  } catch {
    return { state: "unavailable" } as const;
  }
}
export async function writeRetailRefusal(
  scope: RetailRefusalScope,
  expectedDay: number,
  action: RetailRefusalAction,
  io: IO,
  locks?: Locks,
) {
  if (!applies(scope)) return { state: "closed" } as const;
  const clockKey = lifeClockStorageKey({
    destination: "china",
    world: scope.world,
  });
  if (!clockKey || !locks) return { state: "unavailable" } as const;
  try {
    return await locks.request(clockKey, () =>
      locks.request(retailKey, () =>
        locks.request(retailRefusalKey, () => {
          const view = readRetailRefusal(scope, io);
          if (view.state !== "ready") return view;
          const result = advanceRetailRefusal(
            scope,
            view.clock,
            expectedDay,
            view.ticket,
            view.record,
            action,
          );
          if (result.state === "saved")
            io.setItem(retailRefusalKey, JSON.stringify(result.value));
          return result;
        }),
      ),
    );
  } catch {
    return { state: "unavailable" } as const;
  }
}

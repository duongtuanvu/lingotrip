import { factoryQualityDay } from "../../../packages/core/life-factory-quality.ts";
import {
  advanceFactoryQuarantine,
  decodeFactoryQuarantine,
  factoryQuarantineTargets,
  type FactoryQuarantineAction,
} from "../../../packages/core/life-factory-quarantine.ts";
import { lifeClockStorageKey } from "./life-clock-storage.ts";
import {
  factoryQualityKey,
  readFactoryQuality,
  type FactoryScope,
} from "./life-factory-quality-storage.ts";

type IO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
export const factoryQuarantineKey =
  "lingotrip:life:career:v1:china:factory-quarantine";

export function readFactoryQuarantine(scope: FactoryScope, io: IO) {
  if (
    scope.mode !== "life" ||
    scope.destination !== "china" ||
    scope.world !== factoryQuarantineTargets.world ||
    scope.role !== "factory"
  )
    return { state: "closed" } as const;
  try {
    const quality = readFactoryQuality(scope, io);
    if (quality.state !== "ready") return quality;
    const day = factoryQualityDay(scope, quality.clock);
    if (day === undefined) return { state: "closed" } as const;
    if (quality.completion?.day !== day)
      return { state: "prerequisite" } as const;
    const raw = io.getItem(factoryQuarantineKey);
    const stored =
      raw === null ? null : decodeFactoryQuarantine(JSON.parse(raw));
    if (stored === undefined || (stored && stored.day > day))
      return { state: "unavailable" } as const;
    return {
      state: "ready",
      day,
      record: stored?.day === day ? stored : null,
      clock: quality.clock,
      completion: quality.completion,
    } as const;
  } catch {
    return { state: "unavailable" } as const;
  }
}

export async function writeFactoryQuarantine(
  scope: FactoryScope,
  day: number,
  action: FactoryQuarantineAction,
  io: IO,
  locks?: Locks,
) {
  const clockKey = lifeClockStorageKey(scope);
  if (!clockKey || !locks) return { state: "unavailable" } as const;
  try {
    return await locks.request(clockKey, () =>
      locks.request(factoryQualityKey, () =>
        locks.request(factoryQuarantineKey, () => {
          const view = readFactoryQuarantine(scope, io);
          if (view.state !== "ready") return view;
          if (view.day !== day) return { state: "stale" } as const;
          const result = advanceFactoryQuarantine(
            scope,
            view.clock,
            view.completion,
            view.record,
            action,
          );
          if (result.state === "progress")
            io.setItem(factoryQuarantineKey, JSON.stringify(result.value));
          return result;
        }),
      ),
    );
  } catch {
    return { state: "unavailable" } as const;
  }
}

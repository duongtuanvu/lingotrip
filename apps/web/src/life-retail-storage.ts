import { createLifeClock } from "../../../packages/core/life-clock.ts";
import {
  advanceRetail,
  advanceRetailSubstitute,
  readRetailSubstitute,
  decodeRetailDay,
  retailDay,
  type RetailAction,
  type RetailContext,
  type RetailSubstituteAction,
} from "../../../packages/core/life-retail.ts";
import { lifeClockStorageKey, loadLifeClock } from "./life-clock-storage.ts";

type IO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
export const retailKey = "lingotrip:life:career:retail:v1:china";

function clockFor(context: RetailContext, io: IO) {
  if (context.destination !== "china") return;
  const value = loadLifeClock(
    { destination: "china", world: context.world },
    io,
  );
  if (value.state === "saved") return value.clock;
  if (value.state === "empty") return createLifeClock(8 * 60);
}

function stored(io: IO): unknown {
  const value = io.getItem(retailKey);
  return value === null ? null : JSON.parse(value);
}

export function inspectRetail(context: RetailContext, io: IO) {
  const time = clockFor(context, io);
  if (time === undefined) return { state: "unavailable" } as const;
  const day = retailDay(context, time);
  if (!day) return { state: "closed" } as const;
  try {
    const raw = stored(io);
    const value = raw === null ? null : decodeRetailDay(raw);
    if (value === undefined || (value && value.day > day))
      return { state: "unavailable" } as const;
    return {
      state: "open",
      day,
      stage: value?.day === day ? value.stage : undefined,
    } as const;
  } catch {
    return { state: "unavailable" } as const;
  }
}

export async function writeRetail(
  context: RetailContext,
  day: number,
  action: RetailAction,
  io: IO,
  locks: Locks | undefined,
) {
  if (!locks || context.destination !== "china")
    return { state: "unavailable" } as const;
  const key = lifeClockStorageKey({
    destination: "china",
    world: context.world,
  });
  if (!key) return { state: "unavailable" } as const;
  try {
    return await locks.request(key, () =>
      locks.request(retailKey, () => {
        const result = advanceRetail(
          context,
          clockFor(context, io),
          day,
          stored(io),
          action,
        );
        if (result.state === "saved")
          io.setItem(retailKey, JSON.stringify(result.value));
        return result;
      }),
    );
  } catch {
    return { state: "unavailable" } as const;
  }
}

export const retailSubstituteKey =
  "lingotrip:life:career:retail:v1:substitute:china";

function storedSubstitute(io: IO): unknown {
  const value = io.getItem(retailSubstituteKey);
  return value === null ? null : JSON.parse(value);
}

export function inspectRetailSubstitute(context: RetailContext, io: IO) {
  try {
    const day = retailDay(context, clockFor(context, io));
    if (!day) return { state: "closed" } as const;
    return {
      ...readRetailSubstitute(day, stored(io), storedSubstitute(io)),
      day,
    };
  } catch {
    return { state: "unavailable" } as const;
  }
}

export async function writeRetailSubstitute(
  context: RetailContext,
  day: number,
  action: RetailSubstituteAction,
  io: IO,
  locks: Locks | undefined,
) {
  if (!locks || context.destination !== "china")
    return { state: "unavailable" } as const;
  const key = lifeClockStorageKey({
    destination: "china",
    world: context.world,
  });
  if (!key) return { state: "unavailable" } as const;
  try {
    // Use the same nested locks as the ordinary ticket so the prerequisite and
    // time cannot change between reading them and saving a second ticket.
    return await locks.request(key, () =>
      locks.request(retailKey, () => {
        const result = advanceRetailSubstitute(
          context,
          clockFor(context, io),
          day,
          stored(io),
          storedSubstitute(io),
          action,
        );
        if (result.state === "saved")
          io.setItem(retailSubstituteKey, JSON.stringify(result.value));
        return result;
      }),
    );
  } catch {
    return { state: "unavailable" } as const;
  }
}

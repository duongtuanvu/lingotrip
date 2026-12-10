import { createLifeClock } from "../../../packages/core/life-clock.ts";
import {
  advanceRestaurantWork,
  canReceiveRestaurantAmendment,
  decodeRestaurantWorkShift,
  restaurantWorkDay,
  type RestaurantWorkAction,
  type RestaurantWorkContext,
} from "../../../packages/core/life-restaurant-work.ts";
import { lifeClockStorageKey, loadLifeClock } from "./life-clock-storage.ts";

type IO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
export const restaurantWorkKey = "lingotrip:life:career:restaurant:v1:china";

function clockFor(context: RestaurantWorkContext, io: IO) {
  if (context.destination !== "china") return;
  const value = loadLifeClock(
    { destination: "china", world: context.world },
    io,
  );
  if (value.state === "saved") return value.clock;
  if (value.state === "empty") return createLifeClock(8 * 60);
}

function stored(io: IO): unknown {
  const value = io.getItem(restaurantWorkKey);
  return value === null ? null : JSON.parse(value);
}

export function inspectRestaurantWork(context: RestaurantWorkContext, io: IO) {
  const time = clockFor(context, io);
  if (time === undefined) return { state: "unavailable" } as const;
  const day = restaurantWorkDay(context, time);
  if (!day) return { state: "closed" } as const;
  try {
    const raw = stored(io);
    const value = raw === null ? null : decodeRestaurantWorkShift(raw);
    if (value === undefined || (value && value.day > day))
      return { state: "unavailable" } as const;
    return {
      state: "open",
      day,
      stage: value?.day === day ? value.stage : undefined,
      ...(canReceiveRestaurantAmendment(value, day) ? { canAmend: true } : {}),
    } as const;
  } catch {
    return { state: "unavailable" } as const;
  }
}

export async function writeRestaurantWork(
  context: RestaurantWorkContext,
  day: number,
  action: RestaurantWorkAction,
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
      locks.request(restaurantWorkKey, () => {
        const result = advanceRestaurantWork(
          context,
          clockFor(context, io),
          day,
          stored(io),
          action,
        );
        if (result.state === "saved")
          io.setItem(restaurantWorkKey, JSON.stringify(result.value));
        return result;
      }),
    );
  } catch {
    return { state: "unavailable" } as const;
  }
}

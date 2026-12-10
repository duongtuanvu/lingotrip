import { decodeLifeClock } from "./life-clock.ts";
import { readLifeSchedule } from "./life-schedule.ts";

export const restaurantWorkTargets = {
  world: "restaurant",
  manager: "gao",
  orderCard: "protein-table",
  pass: "pickup-tray",
} as const;

export type RestaurantWorkContext = Readonly<{
  destination: string;
  world: string;
  role: string;
}>;
export type RestaurantWorkSpot = Exclude<
  (typeof restaurantWorkTargets)[keyof typeof restaurantWorkTargets],
  "restaurant"
>;
export type RestaurantDish = "tomato-egg" | "beef";
export type RestaurantPreference = "no-scallion" | "less-chili" | "as-usual";
export type RestaurantServing = Readonly<{
  dish: RestaurantDish;
  bowls: 1 | 2;
}>;
export type RestaurantOrder = RestaurantServing &
  Readonly<{ preference: RestaurantPreference }>;
export type RestaurantWorkShift = Readonly<{
  version: 1;
  day: number;
  stage: "received" | "counted" | "confirmed" | "handed-over";
}>;
export type RestaurantWorkAction =
  | { type: "receive"; at: RestaurantWorkSpot }
  | { type: "count"; at: RestaurantWorkSpot; serving: RestaurantServing }
  | {
      type: "confirm";
      at: RestaurantWorkSpot;
      preference: RestaurantPreference;
    }
  | { type: "handoff"; at: RestaurantWorkSpot };

export function restaurantWorkDay(
  context: RestaurantWorkContext,
  input: unknown,
) {
  if (
    context.destination !== "china" ||
    context.world !== restaurantWorkTargets.world ||
    context.role !== "restaurant"
  )
    return;
  const clock = decodeLifeClock(input);
  if (!clock) return;
  const schedule = readLifeSchedule("restaurant", clock);
  return schedule.dayStatus === "active" ? schedule.today?.day : undefined;
}

export function decodeRestaurantWorkShift(
  input: unknown,
): RestaurantWorkShift | undefined {
  if (!input || typeof input !== "object" || Array.isArray(input)) return;
  const r = input as Partial<RestaurantWorkShift>;
  if (
    r.version !== 1 ||
    typeof r.day !== "number" ||
    !Number.isSafeInteger(r.day) ||
    r.day < 1 ||
    (r.day - 1) % 7 >= 5 ||
    (r.stage !== "received" &&
      r.stage !== "counted" &&
      r.stage !== "confirmed" &&
      r.stage !== "handed-over")
  )
    return;
  return { version: 1, day: r.day, stage: r.stage };
}

export const restaurantOrderFor = (day: number): RestaurantOrder =>
  day % 2 === 1
    ? { dish: "tomato-egg", bowls: 2, preference: "no-scallion" }
    : { dish: "beef", bowls: 1, preference: "less-chili" };

export function advanceRestaurantWork(
  context: RestaurantWorkContext,
  clock: unknown,
  expectedDay: number,
  input: unknown,
  action: RestaurantWorkAction,
) {
  const day = restaurantWorkDay(context, clock);
  if (!day || day !== expectedDay) return { state: "closed" } as const;
  const record = input === null ? null : decodeRestaurantWorkShift(input);
  if (record === undefined || (record && record.day > day))
    return { state: "unavailable" } as const;
  const stage = record?.day === day ? record.stage : undefined;
  const save = (stage: RestaurantWorkShift["stage"]) =>
    ({
      state: "saved",
      value: { version: 1, day, stage } satisfies RestaurantWorkShift,
    }) as const;
  if (
    !stage &&
    action.type === "receive" &&
    action.at === restaurantWorkTargets.manager
  )
    return save("received");
  const order = restaurantOrderFor(day);
  if (
    stage === "received" &&
    action.type === "count" &&
    action.at === restaurantWorkTargets.orderCard
  ) {
    if (action.serving.dish !== order.dish)
      return { state: "wrong-dish" } as const;
    if (action.serving.bowls !== order.bowls)
      return { state: "wrong-count" } as const;
    return save("counted");
  }
  if (
    stage === "counted" &&
    action.type === "confirm" &&
    action.at === restaurantWorkTargets.orderCard
  ) {
    if (action.preference !== order.preference)
      return { state: "wrong-preference" } as const;
    return save("confirmed");
  }
  if (
    stage === "confirmed" &&
    action.type === "handoff" &&
    action.at === restaurantWorkTargets.pass
  )
    return save("handed-over");
  return { state: "stale" } as const;
}

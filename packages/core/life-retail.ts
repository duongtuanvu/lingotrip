import { decodeLifeClock } from "./life-clock.ts";
import { readLifeSchedule } from "./life-schedule.ts";

export const retailTargets = {
  world: "convenience",
  manager: "qiao",
  shelf: "labels",
  counter: "cashier-board",
} as const;

export type RetailContext = Readonly<{
  destination: string;
  world: string;
  role: string;
}>;
export type RetailSpot = Exclude<
  (typeof retailTargets)[keyof typeof retailTargets],
  "convenience"
>;
export type RetailProduct = "water" | "milk";
export type RetailChoice = Readonly<{ product: RetailProduct; bottles: 1 | 2 }>;
export type RetailDay = Readonly<{
  version: 1;
  day: number;
  stage: "requested" | "packed" | "handed-over";
}>;
export type RetailAction =
  | { type: "receive"; at: RetailSpot }
  | { type: "pack"; at: RetailSpot; choice: RetailChoice }
  | { type: "handoff"; at: RetailSpot };

export function retailDay(context: RetailContext, input: unknown) {
  if (
    context.destination !== "china" ||
    context.world !== retailTargets.world ||
    context.role !== "retail"
  )
    return;
  const time = decodeLifeClock(input);
  if (!time) return;
  const schedule = readLifeSchedule("retail", time);
  return schedule.dayStatus === "active" ? schedule.today?.day : undefined;
}

export function decodeRetailDay(input: unknown): RetailDay | undefined {
  if (!input || typeof input !== "object" || Array.isArray(input)) return;
  const value = input as Partial<RetailDay>;
  if (
    value.version !== 1 ||
    typeof value.day !== "number" ||
    !Number.isSafeInteger(value.day) ||
    value.day < 1 ||
    (value.day - 1) % 7 >= 5 ||
    (value.stage !== "requested" &&
      value.stage !== "packed" &&
      value.stage !== "handed-over")
  )
    return;
  return { version: 1, day: value.day, stage: value.stage };
}

export function retailOrder(day: number): RetailChoice {
  return { product: day % 2 === 1 ? "water" : "milk", bottles: 2 };
}

export function advanceRetail(
  context: RetailContext,
  time: unknown,
  expectedDay: number,
  input: unknown,
  action: RetailAction,
) {
  const day = retailDay(context, time);
  if (!day || day !== expectedDay) return { state: "closed" } as const;
  const checked = input === null ? null : decodeRetailDay(input);
  if (checked === undefined || (checked && checked.day > day))
    return { state: "unavailable" } as const;
  const stage = checked?.day === day ? checked.stage : undefined;
  const saved = (stage: RetailDay["stage"]) =>
    ({
      state: "saved",
      value: { version: 1, day, stage } satisfies RetailDay,
    }) as const;
  if (
    !stage &&
    action.type === "receive" &&
    action.at === retailTargets.manager
  )
    return saved("requested");
  if (
    stage === "requested" &&
    action.type === "pack" &&
    action.at === retailTargets.shelf
  ) {
    const order = retailOrder(day);
    if (action.choice.product !== order.product)
      return { state: "wrong-product" } as const;
    if (action.choice.bottles !== order.bottles)
      return { state: "wrong-quantity" } as const;
    return saved("packed");
  }
  if (
    stage === "packed" &&
    action.type === "handoff" &&
    action.at === retailTargets.counter
  )
    return saved("handed-over");
  return { state: "stale" } as const;
}

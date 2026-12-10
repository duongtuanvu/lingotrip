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

const substituteStages = [
  "requested",
  "stock-checked",
  "consented",
  "packed",
  "handed-over",
] as const;
export type RetailSubstitute = Readonly<{
  version: 1;
  qualifiedDay: number;
  startedDay: number;
  stage: (typeof substituteStages)[number];
}>;
export type RetailSubstituteAction =
  | { type: "request" | "check-stock" | "pack" | "handoff"; at: RetailSpot }
  | { type: "offer"; at: RetailSpot; choice: string };

function isRetailWorkday(day: unknown): day is number {
  return (
    typeof day === "number" &&
    Number.isSafeInteger(day) &&
    day >= 1 &&
    (day - 1) % 7 < 5
  );
}

export function decodeRetailSubstitute(
  input: unknown,
): RetailSubstitute | undefined {
  if (!input || typeof input !== "object" || Array.isArray(input)) return;
  const value = input as Partial<RetailSubstitute>;
  if (
    value.version !== 1 ||
    !isRetailWorkday(value.qualifiedDay) ||
    !isRetailWorkday(value.startedDay) ||
    value.qualifiedDay > value.startedDay ||
    !substituteStages.some((s) => s === value.stage)
  )
    return;
  return {
    version: 1,
    qualifiedDay: value.qualifiedDay,
    startedDay: value.startedDay,
    stage: value.stage!,
  };
}

export function readRetailSubstitute(
  day: number,
  regular: unknown,
  input: unknown,
) {
  if (input === null) {
    const completed = decodeRetailDay(regular);
    return completed?.stage === "handed-over" && completed.day <= day
      ? ({ state: "offered", qualifiedDay: completed.day } as const)
      : ({ state: "locked" } as const);
  }
  const saved = decodeRetailSubstitute(input);
  if (!saved || saved.startedDay > day)
    return { state: "unavailable" } as const;
  return { state: "active", ticket: saved } as const;
}

export function advanceRetailSubstitute(
  context: RetailContext,
  time: unknown,
  expectedDay: number,
  regular: unknown,
  input: unknown,
  action: RetailSubstituteAction,
) {
  const day = retailDay(context, time);
  if (!day || day !== expectedDay) return { state: "closed" } as const;
  const current = readRetailSubstitute(day, regular, input);
  const save = (value: RetailSubstitute) =>
    ({ state: "saved", value }) as const;
  if (current.state === "unavailable") return current;
  if (
    current.state === "offered" &&
    action.type === "request" &&
    action.at === retailTargets.manager
  ) {
    return save({
      version: 1,
      qualifiedDay: current.qualifiedDay,
      startedDay: day,
      stage: "requested",
    });
  }
  if (current.state !== "active") return { state: "stale" } as const;
  const { ticket } = current;
  const move = (stage: RetailSubstitute["stage"]) => save({ ...ticket, stage });
  if (
    ticket.stage === "requested" &&
    action.type === "check-stock" &&
    action.at === retailTargets.shelf
  )
    return move("stock-checked");
  if (
    ticket.stage === "stock-checked" &&
    action.type === "offer" &&
    action.at === retailTargets.counter
  ) {
    if (action.choice === "milk-in-stock")
      return { state: "wrong-stock" } as const;
    if (action.choice === "one-water")
      return { state: "wrong-quantity" } as const;
    // This authored customer's only affirmative response follows a truthful
    // two-bottle offer. Choosing any other phrase never reserves a substitute.
    if (action.choice === "two-water") return move("consented");
  }
  if (
    ticket.stage === "consented" &&
    action.type === "pack" &&
    action.at === retailTargets.shelf
  )
    return move("packed");
  if (
    ticket.stage === "packed" &&
    action.type === "handoff" &&
    action.at === retailTargets.counter
  )
    return move("handed-over");
  return { state: "stale" } as const;
}

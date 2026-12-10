import { decodeLifeClock } from "./life-clock.ts";
import { readLifeSchedule } from "./life-schedule.ts";

export const logisticsTargets = {
  world: "market",
  npc: "sun",
  station: "packing-station",
  scale: "market-scale",
} as const;
export type LogisticsSpot =
  | typeof logisticsTargets.npc
  | typeof logisticsTargets.station
  | typeof logisticsTargets.scale;
export type LogisticsProduct = "salt" | "sugar";
export type LogisticsContext = Readonly<{
  destination: string;
  world: string;
  role: string;
}>;
export type LogisticsRecord = Readonly<{
  version: 1;
  day: number;
  product?: LogisticsProduct;
  phase: "accepted" | "labeled" | "weighed" | "handed-off";
}>;
export type LogisticsAction =
  | { type: "accept"; at: typeof logisticsTargets.npc }
  | { type: "label"; at: typeof logisticsTargets.station; choice: string }
  | { type: "weigh"; at: typeof logisticsTargets.scale; grams: number }
  | { type: "handoff"; at: typeof logisticsTargets.npc };

export function logisticsDay(scope: LogisticsContext, clock: unknown) {
  if (
    scope.destination !== "china" ||
    scope.world !== logisticsTargets.world ||
    scope.role !== "logistics"
  )
    return;
  const time = decodeLifeClock(clock);
  if (!time) return;
  const live = readLifeSchedule("logistics", time);
  return live.dayStatus === "active" ? live.today?.day : undefined;
}

/** Rotate new orders, never reinterpret a shift that was already accepted. */
export const newLogisticsProduct = (day: number): LogisticsProduct =>
  day % 2 ? "salt" : "sugar";

export function decodeLogisticsRecord(
  input: unknown,
): LogisticsRecord | undefined {
  if (!input || typeof input !== "object" || Array.isArray(input)) return;
  const row = input as Partial<LogisticsRecord>;
  if (
    row.version !== 1 ||
    typeof row.day !== "number" ||
    !Number.isSafeInteger(row.day) ||
    row.day < 1 ||
    !["accepted", "labeled", "weighed", "handed-off"].includes(
      row.phase ?? "",
    ) ||
    (row.product !== undefined &&
      row.product !== "salt" &&
      row.product !== "sugar") ||
    (row.phase === "weighed" && row.product !== "sugar")
  )
    return;
  return {
    version: 1,
    day: row.day,
    phase: row.phase!,
    ...(row.product === undefined ? {} : { product: row.product }),
  };
}

export function advanceLogistics(
  scope: LogisticsContext,
  clock: unknown,
  record: LogisticsRecord | null,
  action: LogisticsAction,
):
  | { state: "saved"; record: LogisticsRecord }
  | { state: "closed" | "stale" | "wrong-label" | "wrong-weight" } {
  const day = logisticsDay(scope, clock);
  if (!day) return { state: "closed" };
  const current = record && decodeLogisticsRecord(record);
  if ((record && !current) || (current && current.day > day))
    return { state: "stale" };
  const step = current?.day === day ? current.phase : undefined;
  // All records before H03 represented salt, even on an even day.
  const product = step
    ? (current?.product ?? "salt")
    : newLogisticsProduct(day);
  const save = (phase: LogisticsRecord["phase"]) => ({
    state: "saved" as const,
    record: { version: 1 as const, day, product, phase },
  });
  if (action.type === "accept" && action.at === logisticsTargets.npc && !step)
    return save("accepted");
  if (
    action.type === "label" &&
    action.at === logisticsTargets.station &&
    step === "accepted"
  )
    return action.choice ===
      (product === "sugar" ? "daily-sugar" : "daily-salt")
      ? save("labeled")
      : { state: "wrong-label" };
  if (
    action.type === "weigh" &&
    action.at === logisticsTargets.scale &&
    step === "labeled" &&
    product === "sugar"
  )
    return action.grams === 500 ? save("weighed") : { state: "wrong-weight" };
  if (
    action.type === "handoff" &&
    action.at === logisticsTargets.npc &&
    ((product === "salt" && step === "labeled") ||
      (product === "sugar" && step === "weighed"))
  )
    return save("handed-off");
  return { state: "stale" };
}

import { decodeLifeClock } from "./life-clock.ts";
import { readLifeSchedule } from "./life-schedule.ts";

export const logisticsTargets = {
  world: "market",
  npc: "sun",
  station: "packing-station",
} as const;
export type LogisticsContext = Readonly<{
  destination: string;
  world: string;
  role: string;
}>;
export type LogisticsRecord = Readonly<{
  version: 1;
  day: number;
  phase: "accepted" | "labeled" | "handed-off";
}>;
export type LogisticsAction =
  | { type: "accept"; at: typeof logisticsTargets.npc }
  | { type: "label"; at: typeof logisticsTargets.station; choice: string }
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
    !["accepted", "labeled", "handed-off"].includes(row.phase ?? "")
  )
    return;
  return { version: 1, day: row.day, phase: row.phase! };
}

export function advanceLogistics(
  scope: LogisticsContext,
  clock: unknown,
  record: LogisticsRecord | null,
  action: LogisticsAction,
):
  | { state: "saved"; record: LogisticsRecord }
  | { state: "closed" | "stale" | "wrong-label" } {
  const day = logisticsDay(scope, clock);
  if (!day) return { state: "closed" };
  const current = record && decodeLogisticsRecord(record);
  if ((record && !current) || (current && current.day > day))
    return { state: "stale" };
  const step = current?.day === day ? current.phase : undefined;
  if (action.type === "accept" && action.at === logisticsTargets.npc && !step)
    return { state: "saved", record: { version: 1, day, phase: "accepted" } };
  if (
    action.type === "label" &&
    action.at === logisticsTargets.station &&
    step === "accepted"
  )
    return action.choice === "daily-salt"
      ? { state: "saved", record: { version: 1, day, phase: "labeled" } }
      : { state: "wrong-label" };
  if (
    action.type === "handoff" &&
    action.at === logisticsTargets.npc &&
    step === "labeled"
  )
    return { state: "saved", record: { version: 1, day, phase: "handed-off" } };
  return { state: "stale" };
}

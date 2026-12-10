import { decodeLifeClock, readLifeCalendar } from "./life-clock.ts";
import {
  logisticsTargets,
  type LogisticsSpot,
} from "./life-logistics-shift.ts";
import { readLifeLogisticsNpcMemory } from "./life-npc-memory.ts";

export type MarketFavorStage = "accepted" | "carrying" | "helped" | "declined";
export type MarketFavor = Readonly<{
  version: 1;
  stage: MarketFavorStage;
  acceptedDay: number;
  helpedDay?: number;
}>;
export type MarketFavorAction =
  | "accept"
  | "decline"
  | "pick-tape"
  | "give-tape";
const day = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 1;

export function decodeMarketFavor(input: unknown): MarketFavor | undefined {
  if (!input || typeof input !== "object" || Array.isArray(input)) return;
  const value = input as Partial<MarketFavor>;
  if (
    value.version !== 1 ||
    !day(value.acceptedDay) ||
    !value.stage ||
    !["accepted", "carrying", "helped", "declined"].includes(value.stage)
  )
    return;
  if (value.stage === "helped") {
    if (!day(value.helpedDay) || value.helpedDay < value.acceptedDay) return;
    return {
      version: 1,
      stage: value.stage,
      acceptedDay: value.acceptedDay,
      helpedDay: value.helpedDay,
    };
  }
  if (value.helpedDay !== undefined) return;
  return { version: 1, stage: value.stage, acceptedDay: value.acceptedDay };
}

/** A single social favor. It never changes item or wage records. */
export function advanceMarketFavor(input: {
  scope: unknown;
  clock: unknown;
  wallet: unknown;
  record?: MarketFavor;
  at: LogisticsSpot;
  action: MarketFavorAction;
}): MarketFavor | undefined {
  const { scope, clock, wallet, record, at, action } = input;
  const now = decodeLifeClock(clock);
  if (!now || !readLifeLogisticsNpcMemory(scope, wallet, now)) return;
  const today = readLifeCalendar(now).day;
  if (
    !record &&
    at === logisticsTargets.npc &&
    (action === "accept" || action === "decline")
  )
    return {
      version: 1,
      stage: action === "accept" ? "accepted" : "declined",
      acceptedDay: today,
    };
  if (!record || !decodeMarketFavor(record) || today < record.acceptedDay)
    return;
  if (
    record.stage === "accepted" &&
    at === logisticsTargets.station &&
    action === "pick-tape"
  )
    return { ...record, stage: "carrying" };
  if (
    record.stage === "carrying" &&
    at === logisticsTargets.npc &&
    action === "give-tape"
  )
    return { ...record, stage: "helped", helpedDay: today };
}

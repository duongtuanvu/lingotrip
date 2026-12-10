import {
  readLifeCharacter,
  type LifeCharacter,
} from "../../../packages/core/life-character.ts";
import { lifeHome } from "../../../packages/core/life-worlds.ts";
import { hasLifeHomeMealBeenServed } from "../../../packages/core/life-home-meal.ts";
import { readMarketAppointment } from "../../../packages/core/life-market-appointment.ts";
import { readLifeCalendar } from "../../../packages/core/life-clock.ts";
import { logisticsTargets } from "../../../packages/core/life-logistics-shift.ts";
import { readFirstLifeLogisticsPaidDay } from "../../../packages/core/life-npc-memory.ts";
import { officeShiftTargets } from "../../../packages/core/life-office-shift.ts";
import { lifeClockStorageKey } from "./life-clock-storage.ts";
import { readLogisticsClock } from "./life-logistics-storage.ts";
import { loadLifeWallet } from "./life-wallet-storage.ts";
import {
  loadMarketAppointment,
  marketAppointmentKey,
} from "./life-market-appointment-storage.ts";
import {
  officeShiftStorageKey,
  readOfficeShift,
} from "./life-office-shift-storage.ts";
import {
  officeConflictKey,
  readOfficeConflict,
} from "./life-office-conflict-storage.ts";
import {
  lifeOfficeFriendshipKey,
  readLifeOfficeFriendship,
} from "./life-office-friendship.ts";

const china = { mode: "life", destination: "china" } as const;
const home = { ...china, world: lifeHome.world } as const;
const market = {
  ...china,
  world: logisticsTargets.world,
  role: "logistics",
} as const;
const office = {
  ...china,
  world: officeShiftTargets.world,
  role: "office",
  preview: true,
} as const;
const walletKey = "lingotrip:life:wallet:v1:china";
const profileKey = "lingotrip:life:character:v1:china";
const keys = new Set([
  lifeClockStorageKey(home),
  walletKey,
  profileKey,
  marketAppointmentKey,
  officeShiftStorageKey,
  officeConflictKey,
  lifeOfficeFriendshipKey,
]);

export function isLifeStoryEvidenceKey(key: string | null) {
  return key === null || keys.has(key);
}

export type LifeStoryEvidence = Readonly<{
  logisticsPaid: boolean;
  marketMet: boolean;
  officeReported: boolean;
  officeHelped: boolean;
  officeConflict: boolean;
  mealCooked: boolean;
}>;
const empty: LifeStoryEvidence = Object.freeze({
  logisticsPaid: false,
  marketMet: false,
  officeReported: false,
  officeHelped: false,
  officeConflict: false,
  mealCooked: false,
});

/** A single read-only projection, never a second ledger or achievement save. */
export function readLifeStoryEvidence(
  character: LifeCharacter,
  source: Pick<Storage, "getItem">,
): LifeStoryEvidence {
  const validated = readLifeCharacter(character);
  if (validated?.destination !== "china") return empty;
  const rows = new Map<string, string | null>();
  const storage = {
    getItem(key: string) {
      if (!rows.has(key)) rows.set(key, source.getItem(key));
      return rows.get(key) ?? null;
    },
    setItem() {
      throw new Error("A story evidence read cannot write game state.");
    },
  };
  const wallet = loadLifeWallet(home, storage);
  const inventory = wallet.state === "saved" ? wallet.inventory : undefined;
  const mealCooked = hasLifeHomeMealBeenServed(home, inventory);
  if (validated.role === "logistics") {
    const time = readLogisticsClock(market, storage);
    if (!inventory || !time) return { ...empty, mealCooked };
    const paidDay = readFirstLifeLogisticsPaidDay(
      { ...market, npc: logisticsTargets.npc },
      inventory,
      time,
    );
    const appointment =
      paidDay === undefined
        ? undefined
        : loadMarketAppointment(market, storage);
    const result = appointment && readMarketAppointment(appointment);
    const now = readLifeCalendar(time);
    const marketMet =
      result?.state === "met" &&
      result.record.stage === "met" &&
      (now.day > result.record.day ||
        (now.day === result.record.day &&
          now.minuteOfDay >= result.record.slot));
    return {
      ...empty,
      mealCooked,
      logisticsPaid: paidDay !== undefined,
      marketMet,
    };
  }
  if (validated.role === "office") {
    const work = readOfficeShift(office, storage);
    const officeReported = work.state === "ready" && work.stage === "completed";
    if (!officeReported) return { ...empty, mealCooked };
    const help = readLifeOfficeFriendship(office, storage);
    const conflict = readOfficeConflict(office, storage);
    return {
      ...empty,
      mealCooked,
      officeReported,
      officeHelped: help.state === "completed",
      officeConflict:
        conflict.state === "ready" && conflict.progress.stage === "completed",
    };
  }
  return { ...empty, mealCooked };
}

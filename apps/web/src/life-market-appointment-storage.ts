import {
  advanceMarketAppointment,
  decodeMarketAppointment,
  readMarketAppointment,
  type MarketAppointmentAction,
  type MarketAppointmentInput,
} from "../../../packages/core/life-market-appointment.ts";
import {
  logisticsTargets,
  type LogisticsContext,
} from "../../../packages/core/life-logistics-shift.ts";
import { readLifeLogisticsNpcMemory } from "../../../packages/core/life-npc-memory.ts";
import { loadLifeClock } from "./life-clock-storage.ts";
import { loadLifeWallet } from "./life-wallet-storage.ts";

type IO = Pick<Storage, "getItem" | "setItem">;
export const marketAppointmentKey =
  "lingotrip:life:event:v1:china:sun-market-appointment";

export function loadMarketAppointment(
  scope: LogisticsContext,
  io: IO,
): MarketAppointmentInput | undefined {
  if (
    scope.destination !== "china" ||
    scope.world !== logisticsTargets.world ||
    scope.role !== "logistics"
  )
    return;
  try {
    const target = { destination: "china", world: scope.world } as const;
    const clock = loadLifeClock(target, io);
    const wallet = loadLifeWallet(target, io);
    if (clock.state !== "saved" || wallet.state !== "saved") return;
    const context = { ...scope, mode: "life", preview: true } as const;
    const memory = readLifeLogisticsNpcMemory(
      { ...context, npc: logisticsTargets.npc },
      wallet.inventory,
      clock.clock,
    );
    if (!memory) return;
    const raw = io.getItem(marketAppointmentKey);
    const record =
      raw === null ? null : decodeMarketAppointment(JSON.parse(raw));
    if (record === undefined) return;
    return { scope: context, clock: clock.clock, memory, record };
  } catch {
    return;
  }
}

export function inspectMarketAppointment(scope: LogisticsContext, io: IO) {
  const current = loadMarketAppointment(scope, io);
  return current && readMarketAppointment(current);
}

export async function commitMarketAppointment(
  scope: LogisticsContext,
  action: Exclude<MarketAppointmentAction, { type: "meet" }>,
  near: () => boolean,
  io: IO,
  locks: Pick<LockManager, "request"> | undefined,
) {
  if (!locks || action.type === "meet") return false;
  try {
    return await locks.request(marketAppointmentKey, () => {
      if (!near()) return false;
      const current = loadMarketAppointment(scope, io);
      if (!current) return false;
      const result = advanceMarketAppointment(current, action);
      if (!result) return false;
      io.setItem(marketAppointmentKey, JSON.stringify(result));
      return true;
    });
  } catch {
    return false;
  }
}

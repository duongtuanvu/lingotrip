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
import type { Point } from "../../../packages/core/world.ts";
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

export type MarketMeetingPresence = Readonly<{
  actor: Point;
  player: Point;
  settled: boolean;
}>;

function withPresence(
  current: MarketAppointmentInput,
  presence?: MarketMeetingPresence,
): MarketAppointmentInput {
  return presence
    ? {
        ...current,
        player: presence.player,
        actor: {
          id: logisticsTargets.npc,
          world: logisticsTargets.world,
          at: presence.actor,
          settled: presence.settled,
        },
      }
    : current;
}
export function inspectMarketAppointment(
  scope: LogisticsContext,
  io: IO,
  presence?: MarketMeetingPresence,
) {
  const current = loadMarketAppointment(scope, io);
  return current && readMarketAppointment(withPresence(current, presence));
}

export async function commitMarketAppointment(
  scope: LogisticsContext,
  action: MarketAppointmentAction,
  near: () => boolean,
  io: IO,
  locks: Pick<LockManager, "request"> | undefined,
  presence?: () => MarketMeetingPresence | undefined,
) {
  if (!locks) return false;
  try {
    return await locks.request(marketAppointmentKey, () => {
      const current = loadMarketAppointment(scope, io);
      if (!current) return false;
      const live = withPresence(current, presence?.());
      const view = readMarketAppointment(live);
      const atMeeting = view.state === "window" && view.ready;
      if (
        action.type === "meet"
          ? !atMeeting
          : !near() && !(action.type === "cancel" && atMeeting)
      )
        return false;
      const result = advanceMarketAppointment(live, action);
      if (!result) return false;
      io.setItem(marketAppointmentKey, JSON.stringify(result));
      return true;
    });
  } catch {
    return false;
  }
}

import { readLifeCalendar } from "../../../packages/core/life-clock.ts";
import {
  logisticsTargets,
  type LogisticsContext,
  type LogisticsSpot,
} from "../../../packages/core/life-logistics-shift.ts";
import {
  advanceMarketFavor,
  decodeMarketFavor,
  type MarketFavorAction,
} from "../../../packages/core/life-market-favor.ts";
import { readLifeLogisticsNpcMemory } from "../../../packages/core/life-npc-memory.ts";
import { loadLifeClock } from "./life-clock-storage.ts";
import { loadLifeWallet } from "./life-wallet-storage.ts";

type IO = Pick<Storage, "getItem" | "setItem">;
export const marketFavorKey = "lingotrip:life:event:v1:china:sun-packing-tape";
function load(scope: LogisticsContext, io: IO) {
  if (
    scope.destination !== "china" ||
    scope.world !== logisticsTargets.world ||
    scope.role !== "logistics"
  )
    return;
  try {
    const target = { destination: "china", world: scope.world } as const;
    const raw = io.getItem(marketFavorKey);
    const record =
      raw === null ? undefined : decodeMarketFavor(JSON.parse(raw));
    if (raw !== null && !record) return;
    const clock = loadLifeClock(target, io);
    const wallet = loadLifeWallet(target, io);
    if (clock.state !== "saved" || wallet.state !== "saved") return;
    const input = { ...scope, mode: "life", npc: logisticsTargets.npc };
    if (!readLifeLogisticsNpcMemory(input, wallet.inventory, clock.clock))
      return;
    if (
      record &&
      (record.helpedDay ?? record.acceptedDay) >
        readLifeCalendar(clock.clock).day
    )
      return;
    return {
      scope: input,
      clock: clock.clock,
      wallet: wallet.inventory,
      record,
    };
  } catch {
    return;
  }
}

export function inspectMarketFavor(scope: LogisticsContext, io: IO) {
  const state = load(scope, io);
  return state && (state.record?.stage ?? "offered");
}

export async function commitMarketFavor(
  scope: LogisticsContext,
  at: LogisticsSpot,
  action: MarketFavorAction,
  isAtTarget: () => boolean,
  io: IO,
  locks: Pick<LockManager, "request"> | undefined,
) {
  if (!locks) return false;
  try {
    return await locks.request(marketFavorKey, () => {
      if (!isAtTarget()) return false;
      const state = load(scope, io);
      if (!state) return false;
      const next = advanceMarketFavor({ ...state, at, action });
      if (!next) return false;
      io.setItem(marketFavorKey, JSON.stringify(next));
      return true;
    });
  } catch {
    return false;
  }
}

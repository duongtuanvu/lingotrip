import { readLifeLogisticsNpcMemory } from "../../../packages/core/life-npc-memory.ts";
import {
  logisticsTargets,
  type LogisticsContext,
} from "../../../packages/core/life-logistics-shift.ts";
import { loadLifeClock } from "./life-clock-storage.ts";
import { loadLifeWallet } from "./life-wallet-storage.ts";

type StorageIO = Pick<Storage, "getItem" | "setItem">;
export const marketAcquaintanceKey =
  "lingotrip:life:event:v1:china:sun-first-paid-handoff";
const readRecord = JSON.stringify({ version: 1, read: true });

/** The note is separate from the underlying, durable acquaintance. */
export function findMarketAcquaintance(
  scope: LogisticsContext,
  storage: StorageIO,
) {
  if (
    scope.destination !== "china" ||
    scope.world !== logisticsTargets.world ||
    scope.role !== "logistics"
  )
    return;
  try {
    const target = { destination: "china", world: scope.world } as const;
    const clock = loadLifeClock(target, storage);
    const wallet = loadLifeWallet(target, storage);
    if (clock.state !== "saved" || wallet.state !== "saved") return;
    const fact = readLifeLogisticsNpcMemory(
      {
        ...scope,
        mode: "life",
        npc: logisticsTargets.npc,
      },
      wallet.inventory,
      clock.clock,
    );
    if (!fact) return;
    const read = storage.getItem(marketAcquaintanceKey);
    if (read !== null && read !== readRecord) return;
    return { fact, read: read === readRecord };
  } catch {
    return;
  }
}

export async function acknowledgeMarketAcquaintance(
  scope: LogisticsContext,
  storage: StorageIO,
  locks: Pick<LockManager, "request"> | undefined,
) {
  if (!locks) return false;
  try {
    return await locks.request(marketAcquaintanceKey, () => {
      const existing = findMarketAcquaintance(scope, storage);
      if (!existing) return false;
      if (!existing.read) storage.setItem(marketAcquaintanceKey, readRecord);
      return true;
    });
  } catch {
    return false;
  }
}

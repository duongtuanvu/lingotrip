import phrases from "../../../content/learning/travel-service-phrases.json" with { type: "json" };
import { readLifeCalendar } from "../../../packages/core/life-clock.ts";
import { readLifeNpcMemory } from "../../../packages/core/life-npc-memory.ts";
import { loadLifeClock, type LifeClockScope } from "./life-clock-storage.ts";
import { loadLifeWallet } from "./life-wallet-storage.ts";

export const hotelNoteTarget = { world: "hotel", object: "room-assistance" };
export const hotelNoteKey = "lingotrip:life:event:v1:china:wang-help-note";
const readRecord = JSON.stringify({ version: 1, read: true });
type StorageIO = Pick<Storage, "getItem" | "setItem">;

export function findHotelNote(scope: LifeClockScope, storage: StorageIO) {
  if (scope.destination !== "china" || scope.world !== hotelNoteTarget.world)
    return;
  try {
    // A corrupt record is neither a fresh event nor safe to replace.
    if (storage.getItem(hotelNoteKey) !== null) return;
  } catch {
    return;
  }
  const clock = loadLifeClock(scope, storage);
  const wallet = loadLifeWallet(scope, storage);
  if (clock.state !== "saved" || wallet.state !== "saved") return;
  const fact = readLifeNpcMemory(
    { ...scope, mode: "life", npc: "wang" },
    wallet.inventory,
  );
  if (!fact || readLifeCalendar(clock.clock).day <= fact.firstPracticeDay)
    return;
  return phrases.find(
    ({ id, point }) =>
      id === "service-hot-water" && point === "hotel/room-assistance",
  );
}

export async function acknowledgeHotelNote(
  scope: LifeClockScope,
  storage: StorageIO,
  locks: Pick<LockManager, "request"> | undefined,
): Promise<boolean> {
  if (
    !locks ||
    scope.destination !== "china" ||
    scope.world !== hotelNoteTarget.world
  )
    return false;
  try {
    return await locks.request(hotelNoteKey, () => {
      if (storage.getItem(hotelNoteKey) === readRecord) return true;
      if (!findHotelNote(scope, storage)) return false;
      storage.setItem(hotelNoteKey, readRecord);
      return true;
    });
  } catch {
    return false;
  }
}

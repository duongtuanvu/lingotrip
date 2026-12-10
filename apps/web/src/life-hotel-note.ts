import phrases from "../../../content/learning/travel-service-phrases.json" with { type: "json" };
import { readLifeCalendar } from "../../../packages/core/life-clock.ts";
import { readLifeNpcMemory } from "../../../packages/core/life-npc-memory.ts";
import { loadLifeClock, type LifeClockScope } from "./life-clock-storage.ts";
import { loadLifeWallet } from "./life-wallet-storage.ts";

export const hotelNoteTarget = { world: "hotel", object: "room-assistance" };
export const hotelNoteKey = "lingotrip:life:event:v1:china:wang-help-note";
const readRecord = JSON.stringify({ version: 1, read: true });
type StorageIO = Pick<Storage, "getItem" | "setItem">;

type HotelNotePhrase = (typeof phrases)[number];
export type HotelNoteView =
  | { state: "unavailable" }
  | { state: "unread" | "read"; phrase: HotelNotePhrase };

/** A view of the same note and acknowledgment used by the hotel interaction. */
export function readHotelNote(
  scope: LifeClockScope,
  storage: StorageIO,
): HotelNoteView {
  if (scope.destination !== "china" || scope.world !== hotelNoteTarget.world)
    return { state: "unavailable" };

  let raw: string | null;
  try {
    raw = storage.getItem(hotelNoteKey);
  } catch {
    return { state: "unavailable" };
  }
  // An unknown or corrupt record may not resurrect or replace the note.
  if (raw !== null && raw !== readRecord) return { state: "unavailable" };

  const clock = loadLifeClock(scope, storage);
  const wallet = loadLifeWallet(scope, storage);
  if (clock.state !== "saved" || wallet.state !== "saved")
    return { state: "unavailable" };
  const fact = readLifeNpcMemory(
    { ...scope, mode: "life", npc: "wang" },
    wallet.inventory,
  );
  if (!fact || readLifeCalendar(clock.clock).day <= fact.firstPracticeDay)
    return { state: "unavailable" };
  const phrase = phrases.find(
    ({ id, point }) =>
      id === "service-hot-water" && point === "hotel/room-assistance",
  );
  return phrase
    ? { state: raw === null ? "unread" : "read", phrase }
    : { state: "unavailable" };
}

export function findHotelNote(scope: LifeClockScope, storage: StorageIO) {
  const view = readHotelNote(scope, storage);
  if (view.state === "unread") return view.phrase;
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

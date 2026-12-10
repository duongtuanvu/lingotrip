import { readLifeNpcMemory } from "../../../packages/core/life-npc-memory.ts";
import type { LifeClockScope } from "./life-clock-storage.ts";
import { hotelNoteKey, readHotelNote } from "./life-hotel-note.ts";
import { loadLifeWallet } from "./life-wallet-storage.ts";

export const lifePhoneWangReplyKey =
  "lingotrip:life:event:v1:china:wang-help-note-reply";

export const lifePhoneWangReply = {
  id: "practice-again",
  zh: "谢谢您。我会再练习这句话。",
  pinyin: "Xièxie nín. Wǒ huì zài liànxí zhè jù huà.",
  vi: "Cảm ơn chị. Tôi sẽ luyện lại câu này.",
} as const;

export type LifePhoneWangReplyView = {
  state: "unavailable" | "available" | "sent";
};

type IO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;

function inspect(scope: LifeClockScope, storage: IO) {
  if (readHotelNote(scope, storage).state !== "read") return;
  // Reuse the hotel's canonical gameplay proof so a reply cannot carry over
  // to a different practice occurrence after a save is restored or replaced.
  const wallet = loadLifeWallet(scope, storage);
  if (wallet.state !== "saved") return;
  const fact = readLifeNpcMemory(
    { ...scope, mode: "life", npc: "wang" },
    wallet.inventory,
  );
  if (!fact) return;
  const expected = JSON.stringify({
    version: 1,
    reply: lifePhoneWangReply.id,
    firstPracticeDay: fact.firstPracticeDay,
  });
  const raw = storage.getItem(lifePhoneWangReplyKey);
  if (raw === null) return { state: "available", expected } as const;
  if (raw === expected) return { state: "sent", expected } as const;
}

export function readLifePhoneWangReply(
  scope: LifeClockScope,
  storage: IO,
): LifePhoneWangReplyView {
  try {
    return { state: inspect(scope, storage)?.state ?? "unavailable" };
  } catch {
    return { state: "unavailable" };
  }
}

/** Store only the authored reply to an already-read in-game message. */
export async function sendLifePhoneWangReply(
  scope: LifeClockScope,
  storage: IO,
  locks: Locks | undefined,
  canCommit: () => boolean,
): Promise<LifePhoneWangReplyView> {
  try {
    if (!locks || canCommit() !== true) return { state: "unavailable" };
    const before = inspect(scope, storage);
    if (!before) return { state: "unavailable" };
    return await locks.request(hotelNoteKey, () =>
      locks.request(lifePhoneWangReplyKey, (): LifePhoneWangReplyView => {
        if (canCommit() !== true) return { state: "unavailable" };
        const current = inspect(scope, storage);
        if (!current || current.expected !== before.expected)
          return { state: "unavailable" };
        if (current.state === "available")
          storage.setItem(lifePhoneWangReplyKey, current.expected);
        return { state: "sent" };
      }),
    );
  } catch {
    return { state: "unavailable" };
  }
}

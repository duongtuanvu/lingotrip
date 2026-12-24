import {
  isLifeOutfit,
  lifeWardrobeChoices,
} from "../../../packages/core/life-wardrobe.ts";
import {
  readLifeCharacter,
  lifeGoals,
  type LifeCharacter,
  type LifeDestination,
} from "../../../packages/core/life-character.ts";

export const lifeCharacterStorageKey = (destination: LifeDestination) =>
  `lingotrip:life:character:v1:${destination}`;
type StorageIO = Pick<Storage, "getItem" | "setItem">;
export type LifeRecord = {
  version: 1;
  revision: number;
  character: LifeCharacter;
};
export type LifeLoad =
  | { state: "saved"; value: LifeRecord }
  | { state: "empty" | "invalid" | "unavailable" };

export function loadLifeCharacter(
  destination: LifeDestination,
  storage: StorageIO,
): LifeLoad {
  let raw: string | null;
  try {
    raw = storage.getItem(lifeCharacterStorageKey(destination));
  } catch {
    return { state: "unavailable" };
  }
  if (raw === null) return { state: "empty" };
  try {
    const input = JSON.parse(raw);
    const character = readLifeCharacter(input?.character);
    if (
      input?.version !== 1 ||
      !Number.isSafeInteger(input.revision) ||
      input.revision < 1 ||
      !character ||
      character.destination !== destination
    )
      return { state: "invalid" };
    return {
      state: "saved",
      value: { version: 1, revision: input.revision, character },
    };
  } catch {
    return { state: "invalid" };
  }
}

export function saveLifeCharacter(
  candidate: LifeCharacter,
  revision: number,
  storage: StorageIO,
): LifeLoad | { state: "changed" } {
  const character = readLifeCharacter(candidate);
  if (!character) return { state: "invalid" };
  const previous = loadLifeCharacter(character.destination, storage);
  if (previous.state === "invalid" || previous.state === "unavailable")
    return previous;
  const current = previous.state === "saved" ? previous.value.revision : 0;
  if (current !== revision) return { state: "changed" };
  if (current >= Number.MAX_SAFE_INTEGER) return { state: "invalid" };
  const value = { version: 1 as const, revision: current + 1, character };
  try {
    storage.setItem(
      lifeCharacterStorageKey(character.destination),
      JSON.stringify(value),
    );
  } catch {
    return { state: "unavailable" };
  }
  return { state: "saved", value };
}

/**
 * Chromium hands localStorage writes to other tabs a moment after a Web Lock is
 * released. Keep the lock briefly after a write, so the next tab in the queue
 * reads the new revision instead of overwriting it.
 */
async function settled<T extends { state: string }>(
  result: T,
  previous: number,
) {
  const saved = result as { state: string; value?: { revision: number } };
  if (saved.state === "saved" && saved.value!.revision !== previous)
    await new Promise((done) => setTimeout(done, 60));
  return result;
}

/** Keep the revision check and localStorage write in the same origin-wide lock. */
export async function saveLifeCharacterAcrossTabs(
  candidate: LifeCharacter,
  revision: number,
  storage: StorageIO,
  locks: Pick<LockManager, "request"> | undefined,
): Promise<ReturnType<typeof saveLifeCharacter>> {
  const character = readLifeCharacter(candidate);
  if (!character) return { state: "invalid" };
  if (!locks) return { state: "unavailable" };
  try {
    return await locks.request(
      lifeCharacterStorageKey(character.destination),
      () => settled(saveLifeCharacter(character, revision, storage), revision),
    );
  } catch {
    return { state: "unavailable" };
  }
}

/** Change only the selected outfit, never initialize or overwrite a character from a stale wardrobe. */
export async function saveLifeOutfitAcrossTabs(
  destination: LifeDestination,
  outfit: unknown,
  expectedRevision: number,
  storage: StorageIO,
  locks: Pick<LockManager, "request"> | undefined,
  canApply: () => boolean,
): Promise<LifeLoad | { state: "changed" }> {
  if (
    !isLifeOutfit(outfit) ||
    !Number.isSafeInteger(expectedRevision) ||
    expectedRevision < 1
  )
    return { state: "invalid" };
  if (!locks) return { state: "unavailable" };
  try {
    return await locks.request(lifeCharacterStorageKey(destination), () => {
      const newest = loadLifeCharacter(destination, storage);
      if (newest.state !== "saved") return newest;
      if (newest.value.revision !== expectedRevision || !canApply())
        return { state: "changed" } as const;
      const { character } = newest.value;
      if (
        lifeWardrobeChoices(character.look, character.hair, character.outfit)
          .outfit === outfit
      )
        return newest;
      return settled(
        saveLifeCharacter({ ...character, outfit }, expectedRevision, storage),
        expectedRevision,
      );
    });
  } catch {
    return { state: "unavailable" };
  }
}

/** Update only the existing China Life goal; use the same lock as creator and wardrobe. */
export async function saveLifeGoalAcrossTabs(
  destination: LifeDestination,
  goal: unknown,
  expectedRevision: number,
  storage: StorageIO,
  locks: Pick<LockManager, "request"> | undefined,
  canApply: () => boolean,
): Promise<LifeLoad | { state: "changed" }> {
  if (
    destination !== "china" ||
    typeof goal !== "string" ||
    !Object.hasOwn(lifeGoals, goal) ||
    !Number.isSafeInteger(expectedRevision) ||
    expectedRevision < 1
  )
    return { state: "invalid" };
  if (!locks) return { state: "unavailable" };
  try {
    return await locks.request(lifeCharacterStorageKey(destination), () => {
      const newest = loadLifeCharacter(destination, storage);
      if (newest.state !== "saved") return newest;
      if (newest.value.revision !== expectedRevision || canApply() !== true)
        return { state: "changed" } as const;
      const { character } = newest.value;
      if (character.goal === goal) return newest;
      return settled(
        saveLifeCharacter(
          { ...character, goal: goal as LifeCharacter["goal"] },
          expectedRevision,
          storage,
        ),
        expectedRevision,
      );
    });
  } catch {
    return { state: "unavailable" };
  }
}

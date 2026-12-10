import { worldById } from "../../../packages/core/content.ts";
import { experienceOwnsWorld } from "../../../packages/core/experiences.ts";
import {
  lifeDestinations,
  type LifeDestination,
} from "../../../packages/core/life-character.ts";
import {
  decodeLifeClock,
  type LifeClock,
} from "../../../packages/core/life-clock.ts";

type StorageIO = Pick<Storage, "getItem" | "setItem">;

export type LifeClockScope = Readonly<{
  /** The existing Life save identifies a playthrough by destination. */
  destination: LifeDestination;
  world: string;
}>;

export type LifeClockLoad =
  | { state: "saved"; clock: LifeClock }
  | { state: "empty" | "invalid" | "unavailable" };

export type LifeClockWrite = LifeClockLoad | { state: "changed" };

export function lifeClockStorageKey({
  destination,
  world,
}: LifeClockScope): string | undefined {
  if (
    !Object.hasOwn(lifeDestinations, destination) ||
    !worldById.has(world) ||
    !experienceOwnsWorld(lifeDestinations[destination].experience, world)
  )
    return;
  // A portal within the same destination must not reset the clock.
  return `lingotrip:life:clock:v1:${destination}`;
}

export function loadLifeClock(
  scope: LifeClockScope,
  storage: StorageIO,
): LifeClockLoad {
  const key = lifeClockStorageKey(scope);
  return key
    ? readClock(key, scope.destination, storage)
    : { state: "invalid" };
}

function readClock(
  key: string,
  destination: LifeDestination,
  storage: StorageIO,
): LifeClockLoad {
  let raw: string | null;
  try {
    raw = storage.getItem(key);
  } catch {
    return { state: "unavailable" };
  }
  if (raw === null) return { state: "empty" };
  try {
    const input = JSON.parse(raw);
    if (input?.version !== 1 || input.destination !== destination)
      return { state: "invalid" };
    const clock = decodeLifeClock(input.clock);
    return clock ? { state: "saved", clock } : { state: "invalid" };
  } catch {
    return { state: "invalid" };
  }
}

/** A null expectation creates the first record. A missing lock fails closed. */
export async function saveLifeClock(
  scope: LifeClockScope,
  clock: LifeClock,
  expectedElapsedMinutes: number | null,
  storage: StorageIO,
  locks: Pick<LockManager, "request"> | undefined,
): Promise<LifeClockWrite> {
  const key = lifeClockStorageKey(scope);
  const next = decodeLifeClock(clock);
  if (
    !key ||
    !next ||
    (expectedElapsedMinutes !== null &&
      (!Number.isSafeInteger(expectedElapsedMinutes) ||
        expectedElapsedMinutes < 0 ||
        next.elapsedMinutes < expectedElapsedMinutes))
  )
    return { state: "invalid" };
  if (!locks) return { state: "unavailable" };
  const { destination } = scope;
  try {
    return await locks.request(key, () => {
      const previous = readClock(key, destination, storage);
      if (previous.state === "invalid" || previous.state === "unavailable")
        return previous;
      const current =
        previous.state === "saved" ? previous.clock.elapsedMinutes : null;
      if (current !== expectedElapsedMinutes) return { state: "changed" };
      if (current !== next.elapsedMinutes)
        storage.setItem(
          key,
          JSON.stringify({ version: 1, destination, clock: next }),
        );
      return { state: "saved", clock: next };
    });
  } catch {
    return { state: "unavailable" };
  }
}

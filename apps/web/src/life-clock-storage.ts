import { lifeWorldById } from "../../../packages/core/life-worlds.ts";
import type { LifeDestination } from "../../../packages/core/life-character.ts";
import {
  decodeLifeClock,
  type LifeClock,
} from "../../../packages/core/life-clock.ts";

type StorageIO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;

export type LifeClockScope = Readonly<{
  /** The existing Life save identifies a playthrough by destination. */
  destination: LifeDestination;
  world: string;
}>;

export type LifeClockLoad =
  | { state: "saved"; clock: LifeClock }
  | { state: "empty" | "invalid" | "unavailable" };

export type LifeClockWrite = LifeClockLoad | { state: "changed" };
export type PassiveLifeClockWrite = LifeClockWrite | { state: "skipped" };

export function lifeClockStorageKey({
  destination,
  world,
}: LifeClockScope): string | undefined {
  if (!lifeWorldById(destination, world)) return;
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
  return saveScopedLifeClock(
    scope,
    clock,
    expectedElapsedMinutes,
    storage,
    locks,
  );
}

/**
 * The caller owns foreground/lecture/lifecycle state and supplies a synchronous
 * guard. Evaluate it while holding the regular clock lock, not when queuing.
 */
export function savePassiveLifeClock(
  scope: LifeClockScope,
  clock: LifeClock,
  expectedElapsedMinutes: number | null,
  storage: StorageIO,
  locks: Locks | undefined,
  canCommit: () => boolean,
): Promise<PassiveLifeClockWrite> {
  return saveScopedLifeClock(
    scope,
    clock,
    expectedElapsedMinutes,
    storage,
    locks,
    canCommit,
  );
}

function saveScopedLifeClock(
  scope: LifeClockScope,
  clock: LifeClock,
  expectedElapsedMinutes: number | null,
  storage: StorageIO,
  locks: Locks | undefined,
): Promise<LifeClockWrite>;
function saveScopedLifeClock(
  scope: LifeClockScope,
  clock: LifeClock,
  expectedElapsedMinutes: number | null,
  storage: StorageIO,
  locks: Locks | undefined,
  canCommit: () => boolean,
): Promise<PassiveLifeClockWrite>;
async function saveScopedLifeClock(
  scope: LifeClockScope,
  clock: LifeClock,
  expectedElapsedMinutes: number | null,
  storage: StorageIO,
  locks: Locks | undefined,
  canCommit?: () => boolean,
): Promise<PassiveLifeClockWrite> {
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
      if (canCommit && canCommit() !== true) return { state: "skipped" };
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

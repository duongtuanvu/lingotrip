import {
  advanceBeihaiWeekend,
  beihaiWeekend,
  readBeihaiWeekend,
  type BeihaiWeekendAction,
  type BeihaiWeekendContext,
  type BeihaiWeekendRecord,
} from "../../../packages/core/life-beihai-weekend.ts";
import { lifeRoles } from "../../../packages/core/life-character.ts";
import { loadLifeClock } from "./life-clock-storage.ts";

type IO = Pick<Storage, "getItem" | "setItem">;
type Scope = Pick<
  BeihaiWeekendContext,
  "mode" | "destination" | "world" | "role" | "preview" | "layered"
>;
type SavedSlot = Readonly<{
  version: 1;
  slot: string;
  event: BeihaiWeekendRecord;
}>;
export type LifeBeihaiWeekendView = ReturnType<typeof readBeihaiWeekend>;

export function lifeBeihaiWeekendStorageKey(scope: Scope): string | undefined {
  if (
    scope.mode !== "life" ||
    scope.destination !== "china" ||
    scope.world !== beihaiWeekend.world ||
    !scope.preview ||
    !scope.layered ||
    !Object.hasOwn(lifeRoles, scope.role)
  )
    return;
  // The current Life playthrough slot is identified by its destination.
  return `lingotrip:life:event:v1:${scope.destination}:${scope.role}:beihai-weekend-walk`;
}

function readSlot(io: IO, key: string): unknown {
  const raw = io.getItem(key);
  if (raw === null) return null;
  const saved = JSON.parse(raw) as Partial<SavedSlot> | null;
  // Only a genuinely missing key is a fresh start. Do not reset bad saves.
  if (saved?.version !== 1 || saved.slot !== key || saved.event == null) return;
  return saved.event;
}

export function inspectLifeBeihaiWeekend(
  context: BeihaiWeekendContext,
  io: IO,
): LifeBeihaiWeekendView {
  const key = lifeBeihaiWeekendStorageKey(context);
  if (!key) return { state: "closed" };
  try {
    const saved = readSlot(io, key);
    const clock = loadLifeClock(
      { destination: "china", world: context.world },
      io,
    );
    if (saved === undefined || clock.state !== "saved")
      return { state: "unavailable" };
    return readBeihaiWeekend(context, clock.clock, saved);
  } catch {
    return { state: "unavailable" };
  }
}

export async function commitLifeBeihaiWeekend(
  action: BeihaiWeekendAction,
  io: IO,
  locks: Pick<LockManager, "request"> | undefined,
  getScene: () => BeihaiWeekendContext | undefined,
): Promise<ReturnType<typeof advanceBeihaiWeekend>> {
  if (!locks) return { state: "unavailable" };
  try {
    const queued = getScene();
    if (!queued) return { state: "unavailable" };
    const key = lifeBeihaiWeekendStorageKey(queued);
    if (!key) return { state: "closed" };
    return await locks.request(key, () => {
      // The player, NPC and time may have advanced while waiting for another tab.
      const live = getScene();
      if (!live || lifeBeihaiWeekendStorageKey(live) !== key)
        return { state: "stale" } as const;
      const clock = loadLifeClock(
        { destination: "china", world: live.world },
        io,
      );
      const saved = readSlot(io, key);
      if (saved === undefined || clock.state !== "saved")
        return { state: "unavailable" } as const;
      const result = advanceBeihaiWeekend(live, clock.clock, saved, action);
      if (result.state === "saved")
        io.setItem(
          key,
          JSON.stringify({
            version: 1,
            slot: key,
            event: result.value,
          } satisfies SavedSlot),
        );
      return result;
    });
  } catch {
    return { state: "unavailable" };
  }
}

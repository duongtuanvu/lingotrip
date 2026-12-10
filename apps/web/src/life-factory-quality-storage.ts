import {
  advanceFactoryQuality,
  decodeFactoryQualityAttempt,
  decodeFactoryQualityCompletion,
  factoryQualityDay,
  factoryQualityTargets,
  type FactoryQualityAction,
  type FactoryQualityAttempt,
  type FactoryQualityCompletion,
} from "../../../packages/core/life-factory-quality.ts";
import { createLifeClock } from "../../../packages/core/life-clock.ts";
import { lifeClockStorageKey, loadLifeClock } from "./life-clock-storage.ts";

export type FactoryScope = Readonly<{
  mode: "life";
  destination: "china" | "uk";
  world: string;
  role: string;
}>;
type IO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
type Stored = Readonly<{
  version: 1;
  attempt: FactoryQualityAttempt | null;
  completion: FactoryQualityCompletion | null;
}>;
export const factoryQualityKey =
  "lingotrip:life:career:v1:china:factory-quality";
const fresh: Stored = { version: 1, attempt: null, completion: null };
const isFactory = (scope: FactoryScope) =>
  scope.mode === "life" &&
  scope.destination === "china" &&
  scope.world === factoryQualityTargets.world &&
  scope.role === "factory";

/** Validate the saved factory activity without reading the clock or writing. */
export function readFactoryQualitySnapshot(
  io: Pick<Storage, "getItem">,
): Stored | undefined {
  const raw = io.getItem(factoryQualityKey);
  if (raw === null) return fresh;
  const input = JSON.parse(raw);
  if (!input || input.version !== 1) return;
  const attempt =
    input.attempt === null ? null : decodeFactoryQualityAttempt(input.attempt);
  const completion =
    input.completion === null
      ? null
      : decodeFactoryQualityCompletion(input.completion);
  if (
    attempt === undefined ||
    completion === undefined ||
    (attempt && completion && attempt.day <= completion.day)
  )
    return;
  return { version: 1, attempt, completion };
}

export function readFactoryQuality(scope: FactoryScope, io: IO) {
  if (!isFactory(scope)) return { state: "closed" } as const;
  try {
    const value = readFactoryQualitySnapshot(io);
    const clockRead = loadLifeClock(scope, io);
    const clock =
      clockRead.state === "saved"
        ? clockRead.clock
        : clockRead.state === "empty"
          ? createLifeClock(480)
          : undefined;
    if (!value || !clock) return { state: "unavailable" } as const;
    const day = factoryQualityDay(scope, clock);
    if (
      day &&
      ((value.attempt && value.attempt.day > day) ||
        (value.completion && value.completion.day > day))
    )
      return { state: "unavailable" } as const;
    return {
      state: "ready",
      clock,
      day,
      attempt: value.attempt?.day === day ? value.attempt : null,
      completion: value.completion,
    } as const;
  } catch {
    return { state: "unavailable" } as const;
  }
}

export async function writeFactoryQuality(
  scope: FactoryScope,
  day: number,
  action: FactoryQualityAction,
  io: IO,
  locks?: Locks,
) {
  if (!isFactory(scope)) return { state: "closed" } as const;
  const clockKey = lifeClockStorageKey(scope);
  if (!locks || !clockKey) return { state: "unavailable" } as const;
  try {
    return await locks.request(clockKey, () =>
      locks.request(factoryQualityKey, () => {
        const view = readFactoryQuality(scope, io);
        if (view.state !== "ready") return view;
        if (view.day !== day) return { state: "closed" } as const;
        const result = advanceFactoryQuality(
          scope,
          view.clock,
          view.completion,
          view.attempt,
          action,
        );
        if (result.state === "progress" || result.state === "completed") {
          const next: Stored =
            result.state === "progress"
              ? {
                  version: 1,
                  attempt: result.attempt,
                  completion: view.completion,
                }
              : { version: 1, attempt: null, completion: result.completion };
          io.setItem(factoryQualityKey, JSON.stringify(next));
        }
        return result;
      }),
    );
  } catch {
    return { state: "unavailable" } as const;
  }
}

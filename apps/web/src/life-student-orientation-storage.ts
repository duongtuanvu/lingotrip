import { createLifeClock } from "../../../packages/core/life-clock.ts";
import {
  advanceStudentOrientation,
  decodeStudentOrientation,
  isStudentOrientationContext,
  type StudentOrientationAction,
  type StudentOrientationContext,
  type StudentOrientationStage,
} from "../../../packages/core/life-student-orientation.ts";
import { lifeClockStorageKey, loadLifeClock } from "./life-clock-storage.ts";

type StorageIO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
export const studentOrientationKey =
  "lingotrip:life:career:v1:china:student-orientation";

export function readStudentOrientation(
  context: StudentOrientationContext,
  storage: StorageIO,
):
  | { state: "ready"; stage: StudentOrientationStage }
  | { state: "locked" | "invalid" | "unavailable" } {
  if (!isStudentOrientationContext(context)) return { state: "locked" };
  let raw: string | null;
  try {
    raw = storage.getItem(studentOrientationKey);
  } catch {
    return { state: "unavailable" };
  }
  if (raw === null) return { state: "ready", stage: "start" };
  try {
    const stage = decodeStudentOrientation(JSON.parse(raw));
    return stage ? { state: "ready", stage } : { state: "invalid" };
  } catch {
    return { state: "invalid" };
  }
}

export async function writeStudentOrientation(
  context: StudentOrientationContext,
  clock: unknown,
  expectedStage: StudentOrientationStage,
  action: StudentOrientationAction,
  storage: StorageIO,
  locks: Locks | undefined,
) {
  if (!isStudentOrientationContext(context))
    return { state: "locked" } as const;
  const clockKey = lifeClockStorageKey(context);
  if (!locks || !clockKey) return { state: "unavailable" } as const;
  try {
    return await locks.request(clockKey, () =>
      locks.request(studentOrientationKey, () => {
        const current = readStudentOrientation(context, storage);
        if (current.state !== "ready") return current;
        if (current.stage !== expectedStage)
          return { state: "changed" } as const;
        const persisted = loadLifeClock(context, storage);
        const authoritative =
          persisted.state === "saved"
            ? persisted.clock
            : persisted.state === "empty"
              ? createLifeClock(8 * 60)
              : undefined;
        if (!authoritative) return { state: "unavailable" } as const;
        // The caller may be looking at stale UI after another tab changed time.
        const intended = advanceStudentOrientation(
          context,
          clock,
          current.stage,
          action,
        );
        if (intended.state !== "ready") return intended;
        const result = advanceStudentOrientation(
          context,
          authoritative,
          current.stage,
          action,
        );
        if (result.state === "ready")
          storage.setItem(
            studentOrientationKey,
            JSON.stringify({ version: 1, stage: result.stage }),
          );
        return result;
      }),
    );
  } catch {
    return { state: "unavailable" } as const;
  }
}

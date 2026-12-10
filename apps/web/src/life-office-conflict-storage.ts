import {
  initialOfficeConflict,
  nextOfficeConflict,
  parseOfficeConflict,
  type OfficeConflictAction,
  type OfficeConflictProgress,
} from "../../../packages/core/life-office-conflict.ts";
import {
  isOfficeShiftEligible,
  type OfficeShiftScope,
} from "../../../packages/core/life-office-shift.ts";
import {
  officeShiftStorageKey,
  readOfficeShift,
} from "./life-office-shift-storage.ts";

import { lifeCharacterStorageKey } from "./life-character-save.ts";

type StorageIO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
export const officeConflictKey =
  "lingotrip:life:career:v1:china:office-conflict";

export function readOfficeConflict(
  scope: OfficeShiftScope,
  storage: StorageIO,
):
  | { state: "ready"; progress: OfficeConflictProgress }
  | { state: "locked" | "invalid" | "unavailable" } {
  if (!isOfficeShiftEligible(scope)) return { state: "locked" };
  const prerequisite = readOfficeShift(scope, storage);
  if (prerequisite.state !== "ready") return prerequisite;
  if (prerequisite.stage !== "completed") return { state: "locked" };

  let raw: string | null;
  try {
    raw = storage.getItem(officeConflictKey);
  } catch {
    return { state: "unavailable" };
  }
  if (raw === null)
    return { state: "ready", progress: { ...initialOfficeConflict } };
  try {
    const input = JSON.parse(raw);
    const progress =
      input?.version === 1 && parseOfficeConflict(input.progress);
    return progress && progress.stage !== "available"
      ? { state: "ready", progress }
      : { state: "invalid" };
  } catch {
    return { state: "invalid" };
  }
}

function branchOf(progress: OfficeConflictProgress) {
  return "branch" in progress ? progress.branch : undefined;
}

export async function writeOfficeConflict(
  scope: OfficeShiftScope,
  expected: OfficeConflictProgress,
  action: OfficeConflictAction,
  storage: StorageIO,
  locks: Locks | undefined,
  canApply?: () => boolean,
) {
  if (!isOfficeShiftEligible(scope)) return { state: "locked" } as const;
  if (!locks) return { state: "unavailable" } as const;
  try {
    const apply = () =>
      locks.request(officeShiftStorageKey, () =>
        locks.request(officeConflictKey, () => {
          if (canApply && canApply() !== true)
            return { state: "changed" } as const;
          const current = readOfficeConflict(scope, storage);
          if (current.state !== "ready") return current;
          if (
            current.progress.stage !== expected.stage ||
            branchOf(current.progress) !== branchOf(expected)
          )
            return { state: "changed" } as const;

          const next = nextOfficeConflict(
            scope,
            true,
            current.progress,
            action,
          );
          if (next.state === "saved")
            storage.setItem(
              officeConflictKey,
              JSON.stringify({ version: 1, progress: next.value }),
            );
          return next;
        }),
      );
    return await (canApply
      ? locks.request(lifeCharacterStorageKey("china"), apply)
      : apply());
  } catch {
    return { state: "unavailable" } as const;
  }
}

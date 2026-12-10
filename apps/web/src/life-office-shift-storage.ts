import {
  isOfficeShiftEligible,
  nextOfficeShiftStage,
  parseOfficeShiftStage,
  type OfficeShiftAction,
  type OfficeShiftScope,
  type OfficeShiftStage,
} from "../../../packages/core/life-office-shift.ts";

type StorageIO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;

export const officeShiftStorageKey =
  "lingotrip:life:career:v1:china:office-meeting";

export function readOfficeShift(
  scope: OfficeShiftScope,
  storage: StorageIO,
):
  | { state: "ready"; stage: OfficeShiftStage }
  | { state: "locked" | "invalid" | "unavailable" } {
  if (!isOfficeShiftEligible(scope)) return { state: "locked" };
  let raw: string | null;
  try {
    raw = storage.getItem(officeShiftStorageKey);
  } catch {
    return { state: "unavailable" };
  }
  if (raw === null) return { state: "ready", stage: "available" };
  try {
    const input = JSON.parse(raw);
    const stage = input?.version === 1 && parseOfficeShiftStage(input.stage);
    return stage && stage !== "available"
      ? { state: "ready", stage }
      : { state: "invalid" };
  } catch {
    return { state: "invalid" };
  }
}

export async function writeOfficeShift(
  scope: OfficeShiftScope,
  expectedStage: OfficeShiftStage,
  action: OfficeShiftAction,
  storage: StorageIO,
  locks: Locks | undefined,
) {
  if (!isOfficeShiftEligible(scope)) return { state: "locked" } as const;
  if (!locks) return { state: "unavailable" } as const;
  try {
    return await locks.request(officeShiftStorageKey, () => {
      const current = readOfficeShift(scope, storage);
      if (current.state !== "ready") return current;
      if (current.stage !== expectedStage) return { state: "changed" } as const;
      const next = nextOfficeShiftStage(scope, current.stage, action);
      if (next.state === "saved")
        storage.setItem(
          officeShiftStorageKey,
          JSON.stringify({ version: 1, stage: next.stage }),
        );
      return next;
    });
  } catch {
    return { state: "unavailable" } as const;
  }
}

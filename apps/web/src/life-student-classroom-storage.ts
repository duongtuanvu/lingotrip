import {
  decodeStudentClassroom,
  isStudentClassroomScope,
  nextStudentClassroomStage,
  type StudentClassroomAction,
  type StudentClassroomScope,
  type StudentClassroomStage,
} from "../../../packages/core/life-student-classroom.ts";
import {
  readStudentOrientation,
  studentOrientationKey,
} from "./life-student-orientation-storage.ts";

type StorageIO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
export const studentClassroomKey =
  "lingotrip:life:career:v1:china:student-classroom";

export function readStudentClassroom(
  scope: StudentClassroomScope,
  storage: StorageIO,
):
  | { state: "ready"; stage: StudentClassroomStage }
  | { state: "locked" | "invalid" | "unavailable" } {
  if (!isStudentClassroomScope(scope)) return { state: "locked" };
  const orientation = readStudentOrientation(scope, storage);
  if (orientation.state !== "ready") return orientation;
  if (orientation.stage !== "completed") return { state: "locked" };
  let raw: string | null;
  try {
    raw = storage.getItem(studentClassroomKey);
  } catch {
    return { state: "unavailable" };
  }
  if (raw === null) return { state: "ready", stage: "available" };
  try {
    const stage = decodeStudentClassroom(JSON.parse(raw));
    return stage ? { state: "ready", stage } : { state: "invalid" };
  } catch {
    return { state: "invalid" };
  }
}

export async function writeStudentClassroom(
  scope: StudentClassroomScope,
  expectedStage: StudentClassroomStage,
  action: StudentClassroomAction,
  storage: StorageIO,
  locks: Locks | undefined,
) {
  if (!isStudentClassroomScope(scope)) return { state: "locked" } as const;
  if (!locks) return { state: "unavailable" } as const;
  try {
    // H13 itself only acquires its own lock after the clock lock. Never
    // acquire the clock here and always acquire H18 after H13.
    return await locks.request(studentOrientationKey, () =>
      locks.request(studentClassroomKey, () => {
        const current = readStudentClassroom(scope, storage);
        if (current.state !== "ready") return current;
        if (current.stage !== expectedStage)
          return { state: "changed" } as const;
        const next = nextStudentClassroomStage(
          scope,
          true,
          current.stage,
          action,
        );
        if (next.state === "saved")
          storage.setItem(
            studentClassroomKey,
            JSON.stringify({ version: 1, stage: next.stage }),
          );
        return next;
      }),
    );
  } catch {
    return { state: "unavailable" } as const;
  }
}

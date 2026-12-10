import type { LifeCharacter, LifeDestination } from "./life-character.ts";
import { decodeLifeClock } from "./life-clock.ts";
import { readLifeSchedule } from "./life-schedule.ts";

export const studentOrientationTargets = {
  world: "courtyard",
  guide: "lan",
  notice: "meeting-notice",
  materials: "class-materials",
} as const;
export const studentOrientationStages = [
  "start",
  "received",
  "notice-read",
  "materials-collected",
  "completed",
] as const;
export type StudentOrientationStage = (typeof studentOrientationStages)[number];
export type StudentOrientationContext = {
  destination: LifeDestination;
  world: string;
  role: LifeCharacter["role"];
};
export type StudentOrientationAction =
  | { type: "receive"; entity: "lan" }
  | { type: "read-notice"; entity: "meeting-notice" }
  | { type: "collect-materials"; entity: "class-materials" }
  | { type: "check-in"; entity: "lan"; time: "10:00" | "11:00" };

export function isStudentOrientationContext(
  context: StudentOrientationContext,
) {
  return (
    context.destination === "china" &&
    context.world === studentOrientationTargets.world &&
    context.role === "student"
  );
}

export function decodeStudentOrientation(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  const { version, stage } = value as Record<string, unknown>;
  if (version !== 1) return;
  return studentOrientationStages.find(
    (entry) => entry !== "start" && entry === stage,
  );
}

export function advanceStudentOrientation(
  context: StudentOrientationContext,
  clockInput: unknown,
  stage: StudentOrientationStage,
  action: StudentOrientationAction,
) {
  if (!isStudentOrientationContext(context))
    return { state: "locked" } as const;
  const clock = decodeLifeClock(clockInput);
  if (!clock || readLifeSchedule("student", clock).dayStatus !== "active")
    return { state: "inactive" } as const;

  const targets = studentOrientationTargets;
  switch (stage) {
    case "start":
      if (action.type === "receive" && action.entity === targets.guide)
        return { state: "ready", stage: "received" } as const;
      break;
    case "received":
      if (action.type === "read-notice" && action.entity === targets.notice)
        return { state: "ready", stage: "notice-read" } as const;
      break;
    case "notice-read":
      if (
        action.type === "collect-materials" &&
        action.entity === targets.materials
      )
        return { state: "ready", stage: "materials-collected" } as const;
      break;
    case "materials-collected":
      if (action.type === "check-in" && action.entity === targets.guide) {
        if (action.time === "10:00")
          return { state: "ready", stage: "completed" } as const;
        return { state: "incorrect" } as const;
      }
      break;
    case "completed":
      break;
  }
  return { state: "changed" } as const;
}

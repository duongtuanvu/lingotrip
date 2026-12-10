import type { LifeNpcScheduleView } from "../../../packages/core/life-npc-schedule.ts";

export type FactoryWorkPose =
  | "idle"
  | "pick-label"
  | "read-label"
  | "return-label";
export type FactoryWorkFrame = Readonly<{
  elapsedMs: number;
  pose: FactoryWorkPose;
}>;
type Activity = Extract<
  LifeNpcScheduleView,
  { state: "ready" }
>["activity"]["code"];
export type FactoryWorkPulse = Readonly<{
  activity: Activity | undefined;
  settledAtWork: boolean;
  paused: boolean;
  reducedMotion: boolean;
  deltaMs: number;
}>;
const cycleMs = 4200;
const reset: FactoryWorkFrame = { elapsedMs: 0, pose: "idle" };

/** Presentation only: do not accumulate suspended time or alter career progress. */
export function pulseFactoryWork(
  previous: FactoryWorkFrame | undefined,
  input: FactoryWorkPulse,
): FactoryWorkFrame {
  return pulseWorkProp(
    previous,
    input.activity === "factory-checking-labels",
    input,
  );
}

export function pulseWorkProp(
  previous: FactoryWorkFrame | undefined,
  onDuty: boolean,
  input: Omit<FactoryWorkPulse, "activity">,
): FactoryWorkFrame {
  if (!onDuty || !input.settledAtWork) return reset;
  const last =
    previous &&
    Number.isFinite(previous.elapsedMs) &&
    previous.elapsedMs >= 0 &&
    previous.elapsedMs < cycleMs
      ? previous.elapsedMs
      : 0;
  if (input.paused) return { elapsedMs: last, pose: "idle" };
  if (input.reducedMotion) return { elapsedMs: last, pose: "read-label" };
  const delta =
    Number.isFinite(input.deltaMs) && input.deltaMs > 0 && input.deltaMs <= 250
      ? Math.min(100, input.deltaMs)
      : 0;
  const elapsedMs = (last + delta) % cycleMs;
  const pose: FactoryWorkPose =
    elapsedMs < 640
      ? "pick-label"
      : elapsedMs < 2220
        ? "read-label"
        : elapsedMs < 2880
          ? "return-label"
          : "idle";
  return { elapsedMs, pose };
}

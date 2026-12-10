import raw from "../../content/events/beijing/missed-station-departure.json" with { type: "json" };
import { decodeLifeClock } from "./life-clock.ts";
import {
  readMissedDeparture,
  missedDepartureTargets,
} from "./life-transit-missed-departure.ts";
import {
  compileWorldEvent,
  restoreWorldEvent,
  worldEventRun,
} from "./world-events.ts";

export const stationRecoveryExercise = "life-dongzhimen-next-time";
const definition = compileWorldEvent(raw, {
  assets: new Set(),
  items: new Set(),
  exercises: new Set([stationRecoveryExercise]),
});
const session = "life-china-station-recovery";
type Scope = Parameters<typeof readMissedDeparture>[0];

/** Compose the timetable policy with the original RPG lesson lifecycle.
 *  The host may only signal He after approaching his actual scene position. */
export function openStationRecoveryEvent(
  scope: Scope,
  clock: unknown,
  record: unknown,
  busy: boolean,
  saved?: unknown,
) {
  if (!definition || busy !== false) return;
  const view = readMissedDeparture(scope, clock, record);
  const time = decodeLifeClock(clock);
  if (view.state !== "missed" || !time) return;
  const instance = `missed-station-${view.record.pinnedAt}`;
  const context = {
    world: missedDepartureTargets.world,
    tick: time.elapsedMinutes,
    busy: false,
    flags: ["missed-simulated-departure"],
  };
  if (saved !== undefined) {
    const restored = restoreWorldEvent(definition, session, saved);
    if (restored?.snapshot().instance === instance)
      return { run: restored, context, next: view.next };
    return;
  }
  const run = worldEventRun(definition, instance, session);
  if (
    !run.accept({ kind: "validate" }) ||
    !run.accept({ kind: "schedule", context }) ||
    !run.accept({ kind: "advance", context })
  )
    return;
  return { run, context, next: view.next };
}

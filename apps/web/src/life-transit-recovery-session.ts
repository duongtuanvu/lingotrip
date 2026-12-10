import {
  advanceMissedDeparture,
  type MissedDepartureAction,
  readMissedDeparture,
} from "../../../packages/core/life-transit-missed-departure.ts";
import {
  openStationRecoveryEvent,
  stationRecoveryExercise,
} from "../../../packages/core/life-transit-recovery-event.ts";

type Scope = Parameters<typeof readMissedDeparture>[0];
type IO = Pick<Storage, "getItem" | "setItem">;
type Live = Readonly<{
  scope: Scope;
  clock: unknown;
  board: boolean;
  agent: boolean;
  busy: boolean;
}>;
export const lifeTransitRecoveryKey =
  "lingotrip:life:event:v1:china:dongzhimen-simulated-train";

function record(io: Pick<Storage, "getItem">) {
  const raw = io.getItem(lifeTransitRecoveryKey);
  return raw === null ? null : (JSON.parse(raw) as unknown);
}
export function viewLifeTransitRecovery(
  live: Live,
  io: Pick<Storage, "getItem">,
) {
  try {
    return readMissedDeparture(live.scope, live.clock, record(io));
  } catch {
    return { state: "unavailable" } as const;
  }
}

export async function commitLifeTransitRecovery(
  action: MissedDepartureAction,
  io: IO,
  locks: Pick<LockManager, "request"> | undefined,
  getLive: () => Live | undefined,
  leavingExpected?: string | null,
) {
  if (!locks) return { state: "unavailable" } as const;
  try {
    return await locks.request(lifeTransitRecoveryKey, () => {
      const live = getLive();
      if (!live || live.busy) return { state: "unavailable" } as const;
      if (action.type === "leave-platform") {
        if (
          leavingExpected === undefined ||
          io.getItem(lifeTransitRecoveryKey) !== leavingExpected
        )
          return { state: "stale" } as const;
      } else if (
        (action.at === "train-board" && !live.board) ||
        (action.at === "he" && !live.agent)
      ) {
        return { state: "unavailable" } as const;
      }
      const previous = record(io);
      const updated = advanceMissedDeparture(
        live.scope,
        live.clock,
        previous,
        action,
      );
      if (updated.state !== "saved") return updated;
      if (action.type === "confirm") {
        const lesson = openStationRecoveryEvent(
          live.scope,
          live.clock,
          previous,
          false,
        );
        if (!lesson) return { state: "unavailable" } as const;
        const { run, context } = lesson;
        if (
          !run.accept({
            kind: "signal",
            signal: "interaction",
            ref: "he",
            context,
          }) ||
          !run.accept({ kind: "advance", context }) ||
          !run.accept({
            kind: "signal",
            signal: "correct-answer",
            ref: stationRecoveryExercise,
            context,
          }) ||
          !run.accept({ kind: "advance", context }) ||
          run.view().outcome !== "completed"
        )
          return { state: "unavailable" } as const;
      }
      io.setItem(lifeTransitRecoveryKey, JSON.stringify(updated.value));
      return updated;
    });
  } catch {
    return { state: "unavailable" } as const;
  }
}

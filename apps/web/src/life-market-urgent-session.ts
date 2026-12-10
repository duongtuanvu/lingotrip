import {
  marketUrgent,
  readMarketUrgent,
  signalMarketUrgent,
  startMarketUrgent,
  type MarketUrgentAction,
  type MarketUrgentLive,
} from "../../../packages/core/life-market-urgent.ts";
import type { Point } from "../../../packages/core/world.ts";
import { loadLifeClock } from "./life-clock-storage.ts";
import { inspectLogisticsDestinationHistory } from "./life-logistics-destination-storage.ts";
import { inspectLogistics } from "./life-logistics-storage.ts";
import { loadLifeWallet } from "./life-wallet-storage.ts";
import { inspectMarketAppointment } from "./life-market-appointment-storage.ts";
import { inspectMarketFavor } from "./life-market-favor-storage.ts";

type Scope = MarketUrgentLive["scope"];
export type MarketUrgentIntent =
  | { kind: "prepare" | "read" | "handback" | "decline" }
  | { kind: "answer"; option: string };
export type MarketUrgentPanelView =
  | ReturnType<typeof readMarketUrgent>
  | { state: "available" };
type IO = Pick<Storage, "getItem" | "setItem">;
export const lifeMarketUrgentKey =
  "lingotrip:life:event:v1:china:market-urgent-parcel";

function buildLive(
  scope: Scope,
  player: Point,
  busy: boolean,
  io: IO,
): MarketUrgentLive | undefined {
  if (
    scope.mode !== "life" ||
    !scope.preview ||
    scope.destination !== "china" ||
    scope.world !== marketUrgent.world ||
    scope.role !== "logistics"
  )
    return;
  const clock = loadLifeClock({ destination: "china", world: scope.world }, io);
  const wallet = loadLifeWallet(
    { destination: "china", world: scope.world },
    io,
  );
  const history = inspectLogisticsDestinationHistory(scope, io);
  if (
    clock.state !== "saved" ||
    wallet.state !== "saved" ||
    history.state !== "saved"
  )
    return;
  const primary = inspectLogistics(scope, io);
  const favor = inspectMarketFavor(scope, io);
  const appointment = inspectMarketAppointment(scope, io);
  return {
    scope,
    player,
    clock: clock.clock,
    wallet: wallet.inventory,
    ticket: history.ticket,
    authenticatedHistory: true,
    busy:
      busy ||
      primary.state === "unavailable" ||
      (primary.state === "open" &&
        primary.phase !== undefined &&
        primary.phase !== "handed-off") ||
      favor === "accepted" ||
      favor === "carrying",
    appointment:
      appointment?.state === "scheduled" || appointment?.state === "window",
  };
}
function history(io: IO) {
  const raw = io.getItem(lifeMarketUrgentKey);
  return raw === null ? null : (JSON.parse(raw) as unknown);
}
export function inspectLifeMarketUrgent(
  scope: Scope,
  player: Point,
  busy: boolean,
  io: IO,
): MarketUrgentPanelView {
  try {
    const live = buildLive(scope, player, busy, io);
    if (!live) return;
    const saved = history(io);
    return startMarketUrgent(live, saved)
      ? { state: "available" }
      : readMarketUrgent(live, saved);
  } catch {
    return;
  }
}
export async function commitLifeMarketUrgent(
  intent: MarketUrgentIntent,
  io: IO,
  locks: Pick<LockManager, "request"> | undefined,
  getScene: () => { scope: Scope; player: Point; busy: boolean } | undefined,
) {
  if (!locks) return "unavailable";
  try {
    return await locks.request(lifeMarketUrgentKey, () => {
      const scene = getScene();
      const live =
        scene && buildLive(scene.scope, scene.player, scene.busy, io);
      if (!live) return "unavailable";
      const previous = history(io);
      if (intent.kind === "prepare") {
        const next = startMarketUrgent(live, previous);
        if (!next) return "unavailable";
        io.setItem(lifeMarketUrgentKey, JSON.stringify(next));
        return "saved";
      }
      const action: MarketUrgentAction =
        intent.kind === "read"
          ? { kind: "inspect", at: marketUrgent.station }
          : intent.kind === "handback"
            ? { kind: "handoff", at: marketUrgent.npc }
            : intent.kind === "answer"
              ? {
                  kind: "answer",
                  option: intent.option,
                  at: marketUrgent.station,
                }
              : { kind: "decline" };
      // Declining an offer is also terminal for this shift; do not publish an
      // intermediate start before recording the same explicit decline.
      const journal =
        intent.kind === "decline"
          ? (startMarketUrgent(live, previous) ?? previous)
          : previous;
      const result = signalMarketUrgent(live, journal, action);
      if (result?.state === "wrong") return "wrong";
      if (result?.state !== "saved") return "unavailable";
      io.setItem(lifeMarketUrgentKey, JSON.stringify(result.value));
      return "saved";
    });
  } catch {
    return "unavailable";
  }
}

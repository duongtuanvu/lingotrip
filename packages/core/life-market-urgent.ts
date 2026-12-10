import raw from "../../content/events/beijing/life-market-urgent.json" with { type: "json" };
import { marketUrgentReading as copy } from "../language/life-market-urgent.ts";
import {
  decodeLifeClock,
  readLifeCalendar,
  LIFE_MINUTES_PER_DAY,
} from "./life-clock.ts";
import { readInventory } from "./inventory.ts";
import { decodeLogisticsDestinationTicket } from "./life-logistics-destination.ts";
import {
  logisticsDay,
  logisticsTargets,
  type LogisticsContext,
} from "./life-logistics-shift.ts";
import {
  compileWorldEvent,
  restoreWorldEvent,
  worldEventRun,
} from "./world-events.ts";
import { distance, type Point } from "./world.ts";

export const marketUrgent = {
  ...logisticsTargets,
  session: "life-china-market-urgent",
  sun: { x: 8.3, y: 8.1 },
  packing: { x: 17.25, y: 13.7 },
  radius: 0.38,
  duration: 45,
  minimum: 20,
} as const;
const definition = compileWorldEvent(raw, {
  assets: new Set(),
  items: new Set(),
  exercises: new Set([copy.id]),
});
type Run = ReturnType<typeof worldEventRun>;
export type MarketUrgentJournal = ReturnType<Run["snapshot"]>;
export type MarketUrgentLive = Readonly<{
  scope: LogisticsContext & { mode: string; preview: boolean };
  clock: unknown;
  wallet: unknown;
  ticket: unknown;
  /** From inspectLogisticsDestinationHistory: saved/confirmed after validating H08. */
  authenticatedHistory: boolean;
  busy: boolean;
  appointment: boolean;
  player?: Point;
}>;
export type MarketUrgentAction =
  | { kind: "inspect"; at: string }
  | { kind: "answer"; at: string; option: string }
  | { kind: "handoff"; at: string }
  | { kind: "decline" };
const wage = /^life-wage-logistics-day-([1-9][0-9]{0,12})$/u;
function supported(i: MarketUrgentLive) {
  if (
    i.scope.mode !== "life" ||
    i.scope.destination !== "china" ||
    i.scope.world !== marketUrgent.world ||
    i.scope.role !== "logistics" ||
    i.scope.preview !== true ||
    i.authenticatedHistory !== true
  )
    return;
  const clock = decodeLifeClock(i.clock),
    ticket = decodeLogisticsDestinationTicket(i.ticket),
    wallet = readInventory(i.wallet, "beijing");
  if (!clock || ticket?.stage !== "confirmed" || wallet?.openingFen !== 0)
    return;
  const { day, minuteOfDay } = readLifeCalendar(clock);
  if (
    ticket.startedDay > day ||
    !wallet.wallet.some(({ id, deltaFen }) => {
      const n = Number(wage.exec(id)?.[1] ?? 0);
      return (
        deltaFen === 600 && n > 0 && n <= ticket.startedDay && (n - 1) % 7 < 5
      );
    })
  )
    return;
  return { clock, day, minuteOfDay };
}
const near = (p: Point | undefined, at: Point) =>
  !!p &&
  Number.isFinite(p.x) &&
  Number.isFinite(p.y) &&
  distance(p, at) <= marketUrgent.radius;
const instance = (day: number) => `market-urgent-d${day}`;
const context = (tick: number) => ({
  world: marketUrgent.world,
  tick,
  flags: ["verified-shipment"],
  busy: false,
});
function restore(saved: unknown) {
  if (!definition) return;
  const run = restoreWorldEvent(definition, marketUrgent.session, saved);
  if (!run) return;
  const snapshot = run.snapshot();
  const schedule = snapshot.journal.find((entry) => entry.kind === "schedule");
  if (schedule?.kind !== "schedule") return;
  const tick = schedule.context.tick,
    start = tick % LIFE_MINUTES_PER_DAY,
    day = (tick - start) / LIFE_MINUTES_PER_DAY + 1;
  const deadline = tick + Math.min(marketUrgent.duration, 720 - start);
  if (
    snapshot.instance !== instance(day) ||
    day % 7 === 6 ||
    day % 7 === 0 ||
    start < 480 ||
    start > 720 - marketUrgent.minimum ||
    !Number.isSafeInteger(deadline)
  )
    return;
  return { run, tick, deadline, day };
}

export function startMarketUrgent(i: MarketUrgentLive, saved: unknown) {
  if (
    !definition ||
    i.busy !== false ||
    i.appointment !== false ||
    !near(i.player, marketUrgent.sun)
  )
    return;
  const env = supported(i);
  if (
    !env ||
    !logisticsDay(i.scope, env.clock) ||
    env.minuteOfDay > 720 - marketUrgent.minimum
  )
    return;
  if (
    !Number.isSafeInteger(
      env.clock.elapsedMinutes +
        Math.min(marketUrgent.duration, 720 - env.minuteOfDay),
    )
  )
    return;
  const before = saved === null ? undefined : restore(saved);
  if (saved !== null && (!before || before.day >= env.day)) return;
  const run = worldEventRun(
    definition,
    instance(env.day),
    marketUrgent.session,
  );
  const current = {
    ...context(env.clock.elapsedMinutes),
    ...(before ? { previousFinish: before.deadline } : {}),
  };
  if (
    run.accept({ kind: "validate" }) &&
    run.accept({ kind: "schedule", context: current }) &&
    run.accept({ kind: "advance", context: current })
  )
    return run.snapshot();
}
export function readMarketUrgent(i: MarketUrgentLive, saved: unknown) {
  const env = supported(i),
    event = restore(saved);
  if (!env || !event || env.clock.elapsedMinutes < event.tick) return;
  const view = event.run.view();
  if (view.outcome)
    return { state: view.outcome, deadline: event.deadline } as const;
  if (env.clock.elapsedMinutes >= event.deadline)
    return { state: "expired", deadline: event.deadline } as const;
  if (i.busy !== false || i.appointment !== false)
    return { state: "paused", deadline: event.deadline } as const;
  return {
    state: "active",
    step: view.cursor,
    deadline: event.deadline,
  } as const;
}
export function signalMarketUrgent(
  i: MarketUrgentLive,
  saved: unknown,
  action: MarketUrgentAction,
) {
  const env = supported(i),
    event = restore(saved);
  if (!env || !event || env.clock.elapsedMinutes < event.tick) return;
  const { run } = event;
  if (run.view().outcome) return;
  if (action.kind === "decline") {
    if (near(i.player, marketUrgent.sun) && run.accept({ kind: "cancel" }))
      return { state: "saved", value: run.snapshot() } as const;
    return;
  }
  if (
    i.busy !== false ||
    i.appointment !== false ||
    env.clock.elapsedMinutes >= event.deadline ||
    !logisticsDay(i.scope, env.clock)
  )
    return;
  const handoff = action.kind === "handoff",
    at = handoff ? marketUrgent.npc : marketUrgent.station;
  if (
    action.at !== at ||
    !near(i.player, handoff ? marketUrgent.sun : marketUrgent.packing)
  )
    return;
  if (
    action.kind === "answer" &&
    run.view().cursor === "compare-label" &&
    action.option !== copy.correct
  )
    return { state: "wrong" } as const;
  const current = context(env.clock.elapsedMinutes);
  if (
    run.accept({
      kind: "signal",
      signal: action.kind === "answer" ? "correct-answer" : "interaction",
      ref: action.kind === "answer" ? copy.id : at,
      context: current,
    }) &&
    run.accept({ kind: "advance", context: current })
  )
    return { state: "saved", value: run.snapshot() } as const;
}

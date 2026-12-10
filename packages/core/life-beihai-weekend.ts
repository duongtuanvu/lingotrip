import { lifeRoles } from "./life-character.ts";
import { decodeLifeClock, readLifeCalendar } from "./life-clock.ts";
import { readLifeSchedule } from "./life-schedule.ts";
import { distance, type Point } from "./world.ts";
import {
  compileWorldEvent,
  restoreWorldEvent,
  worldEventRun,
} from "./world-events.ts";

export const beihaiWeekend = {
  world: "beihai",
  npc: "marta",
  lookout: "lake-watch",
  start: { x: 7.7, y: 8.1 },
  startApproach: { x: 7.7, y: 9.05 },
  arrival: { x: 13.1, y: 8.45 },
  arrivalApproach: { x: 13.1, y: 9.2 },
  offer: {
    zh: "我们沿着湖边走一走吧。",
    pinyin: "Wǒmen yánzhe húbiān zǒu yi zǒu ba.",
    vi: "Chúng ta đi dạo một lát dọc bờ hồ nhé.",
  },
  finish: {
    zh: "从这里可以看到湖对岸。谢谢你陪我散步。",
    pinyin: "Cóng zhèlǐ kěyǐ kàndào hú duì'àn. Xièxie nǐ péi wǒ sànbù.",
    vi: "Từ đây có thể nhìn thấy bờ bên kia của hồ. Cảm ơn bạn đã đi dạo cùng tôi.",
  },
} as const;
const def = compileWorldEvent(
  {
    id: "beihai-weekend-walk",
    version: 1,
    experience: "beijing",
    world: beihaiWeekend.world,
    entry: "walk",
    requiredFlag: "weekend-walk-ready",
    cooldownTicks: 0,
    actors: [],
    steps: {
      walk: {
        kind: "wait",
        signal: "interaction",
        ref: beihaiWeekend.lookout,
        next: "met",
      },
      met: { kind: "finish", outcome: "completed" },
    },
  },
  { assets: new Set(), items: new Set(), exercises: new Set() },
);
const session = "beihai-life-weekend";
type Snapshot = ReturnType<ReturnType<typeof worldEventRun>["snapshot"]>;
export type BeihaiWeekendRecord = Readonly<{
  version: 1;
  week: number;
  day: number;
  run: Snapshot;
}>;
export type BeihaiWeekendContext = Readonly<{
  mode: string;
  destination: string;
  world: string;
  role: string;
  preview: boolean;
  layered: boolean;
  busy: boolean;
  player: Point;
  actors: readonly (Point & { id: string; visible: boolean })[];
}>;
export type BeihaiWeekendAction =
  | { type: "accept" | "dismiss"; at: typeof beihaiWeekend.npc; week: number }
  | { type: "complete"; at: typeof beihaiWeekend.lookout; week: number };

function recover(input: unknown) {
  if (!def || !input || typeof input !== "object" || Array.isArray(input))
    return;
  const value = input as Partial<BeihaiWeekendRecord>;
  const { version, week, day } = value;
  if (
    version !== 1 ||
    typeof week !== "number" ||
    !Number.isSafeInteger(week) ||
    week < 1 ||
    typeof day !== "number" ||
    !Number.isSafeInteger(day) ||
    day < 1 ||
    Math.floor((day - 1) / 7) + 1 !== week ||
    (day - 1) % 7 < 5 ||
    value.run?.instance !== instance(week)
  )
    return;
  const run = restoreWorldEvent(def, session, value.run);
  if (!run) return;
  let lastTick = -1;
  for (const entry of run.snapshot().journal) {
    if (!("context" in entry)) continue;
    const { day: observed, minuteOfDay } = readLifeCalendar({
      version: 1,
      elapsedMinutes: entry.context.tick,
    });
    if (observed !== day || minuteOfDay < 600 || minuteOfDay >= 780) return;
    lastTick = entry.context.tick;
  }
  if (lastTick < 0) return;
  const state = run.view();
  if (state.status !== "waiting" && state.status !== "cleanup") return;
  if (state.status === "cleanup" && (state.effect || !state.outcome)) return;
  return { week, day, lastTick, run };
}
function instance(week: number) {
  return "beihai-w" + week;
}
function finite(point: Point) {
  return Number.isFinite(point.x) && Number.isFinite(point.y);
}
function near(ctx: BeihaiWeekendContext, place: "start" | "arrival") {
  const [actor, ...duplicates] = ctx.actors.filter(
    ({ id }) => id === beihaiWeekend.npc,
  );
  const approach =
    place === "start"
      ? beihaiWeekend.startApproach
      : beihaiWeekend.arrivalApproach;
  return (
    !!actor &&
    actor.visible &&
    !duplicates.length &&
    finite(actor) &&
    finite(ctx.player) &&
    distance(actor, beihaiWeekend[place]) <= 0.16 &&
    distance(ctx.player, approach) <= 0.42 &&
    distance(actor, ctx.player) <= 1.35
  );
}
function contextView(
  ctx: BeihaiWeekendContext,
  clock: unknown,
  input: unknown,
) {
  const role = ctx.role as keyof typeof lifeRoles;
  if (
    ctx.mode !== "life" ||
    ctx.destination !== "china" ||
    ctx.world !== beihaiWeekend.world ||
    !ctx.preview ||
    !ctx.layered ||
    !Object.hasOwn(lifeRoles, role)
  )
    return { state: "closed" } as const;
  const live = decodeLifeClock(clock);
  if (!def || !live) return { state: "unavailable" } as const;
  const { week, day, weekday, minuteOfDay } = readLifeCalendar(live);
  if (
    (weekday !== "saturday" && weekday !== "sunday") ||
    minuteOfDay < 600 ||
    minuteOfDay >= 780 ||
    readLifeSchedule(role, live).dayStatus === "active"
  )
    return { state: "closed" } as const;
  if (ctx.busy) return { state: "paused" } as const;
  const previous = input === null ? null : recover(input);
  if (
    previous === undefined ||
    (previous && previous.lastTick > live.elapsedMinutes)
  )
    return { state: "unavailable" } as const;
  if (!previous || previous.week !== week)
    return {
      state: "offered",
      week,
      day,
      tick: live.elapsedMinutes,
      near: near(ctx, "start"),
    } as const;
  const state = previous.run.view();
  if (state.outcome === "cancelled") return { state: "dismissed" } as const;
  if (state.outcome === "completed") return { state: "completed" } as const;
  if (previous.day !== day) return { state: "expired" } as const;
  return {
    state: "walking",
    week,
    day,
    tick: live.elapsedMinutes,
    run: previous.run,
    near: near(ctx, "arrival"),
  } as const;
}

/** Read UI and motion intent without exposing mutable event engine state. */
export function readBeihaiWeekend(
  ctx: BeihaiWeekendContext,
  clock: unknown,
  input: unknown,
) {
  const view = contextView(ctx, clock, input);
  if (view.state === "offered")
    return {
      state: view.state,
      week: view.week,
      canAccept: view.near,
    } as const;
  if (view.state === "walking")
    return {
      state: view.state,
      week: view.week,
      target: beihaiWeekend.arrival,
      canComplete: view.near,
    } as const;
  return view;
}

export function advanceBeihaiWeekend(
  ctx: BeihaiWeekendContext,
  clock: unknown,
  input: unknown,
  action: BeihaiWeekendAction,
) {
  const view = contextView(ctx, clock, input);
  if (
    view.state === "paused" ||
    view.state === "unavailable" ||
    view.state === "closed"
  )
    return view;
  if (
    !def ||
    !action ||
    (view.state !== "offered" && view.state !== "walking") ||
    action.week !== view.week
  )
    return { state: "stale" } as const;
  const run =
    view.state === "offered"
      ? worldEventRun(def, instance(view.week), session)
      : view.run;
  const engineContext = {
    world: beihaiWeekend.world,
    tick: view.tick,
    busy: false,
    flags: ["weekend-walk-ready"],
  };
  if (view.state === "offered") {
    if (
      action.at !== beihaiWeekend.npc ||
      (action.type !== "accept" && action.type !== "dismiss") ||
      !view.near
    )
      return { state: "stale" } as const;
    if (
      !run.accept({ kind: "validate" }) ||
      !run.accept({ kind: "schedule", context: engineContext }) ||
      !run.accept({ kind: "advance", context: engineContext })
    )
      return { state: "unavailable" } as const;
  } else if (action.type === "complete") {
    if (action.at !== beihaiWeekend.lookout || !view.near)
      return { state: "not-together" } as const;
    if (
      !run.accept({
        kind: "signal",
        signal: "interaction",
        ref: beihaiWeekend.lookout,
        context: engineContext,
      }) ||
      !run.accept({ kind: "advance", context: engineContext })
    )
      return { state: "unavailable" } as const;
  } else if (action.type !== "dismiss" || action.at !== beihaiWeekend.npc) {
    return { state: "stale" } as const;
  }
  if (action.type === "dismiss" && !run.accept({ kind: "cancel" }))
    return { state: "unavailable" } as const;
  if (action.type === "dismiss" || action.type === "complete") {
    if (!run.accept({ kind: "cleanup" }))
      return { state: "unavailable" } as const;
    const effect = run.view().effect;
    if (
      effect?.action.kind !== "cleanup" ||
      effect.action.actorIds.length ||
      !run.accept({ kind: "receipt", id: effect.id })
    )
      return { state: "unavailable" } as const;
  }
  return {
    state: "saved",
    value: {
      version: 1,
      week: view.week,
      day: view.day,
      run: run.snapshot(),
    } satisfies BeihaiWeekendRecord,
  } as const;
}

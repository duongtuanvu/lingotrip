import {
  decodeLifeClock,
  LIFE_MINUTES_PER_DAY,
  readLifeCalendar,
} from "./life-clock.ts";
import type { LifeLogisticsNpcMemory } from "./life-npc-memory.ts";
import { distance, type Point } from "./world.ts";

export const marketAppointment = {
  world: "market",
  npc: "sun",
  actor: { x: 7.7, y: 9 },
  player: { x: 8.45, y: 9.25 },
  slots: [735, 765],
  duration: 15,
} as const;
type Slot = (typeof marketAppointment.slots)[number];
export type MarketAppointmentScope = Readonly<{
  mode: string;
  destination: string;
  world: string;
  role: string;
  preview: boolean;
}>;
export type MarketAppointmentRecord = Readonly<
  { version: 1; sourceDay: number } & (
    | { stage: "declined"; day: number }
    | {
        stage: "scheduled" | "cancelled" | "met";
        day: number;
        slot: Slot;
        rescheduled: boolean;
      }
  )
>;
type Actor = Readonly<{
  id: string;
  world: string;
  at: Point;
  settled: boolean;
}>;
export type MarketAppointmentAction =
  | { type: "accept"; day: number; slot: Slot }
  | { type: "decline"; day: number }
  | { type: "reschedule"; day: number; expectedSlot: Slot; slot: Slot }
  | { type: "cancel" | "meet"; day: number; expectedSlot: Slot };
export type MarketAppointmentInput = Readonly<{
  scope: MarketAppointmentScope;
  clock: unknown;
  memory?: LifeLogisticsNpcMemory;
  record: MarketAppointmentRecord | null;
  player?: Point;
  actor?: Actor;
}>;
const maxDay =
  Math.floor(
    (Number.MAX_SAFE_INTEGER - (LIFE_MINUTES_PER_DAY - 1)) /
      LIFE_MINUTES_PER_DAY,
  ) + 1;
const validDay = (value: unknown): value is number =>
  typeof value === "number" &&
  Number.isSafeInteger(value) &&
  value > 0 &&
  value <= maxDay;
const workday = (day: number) => (day - 1) % 7 < 5;
const validSlot = (value: unknown): value is Slot =>
  marketAppointment.slots.some((s) => s === value);
const safePoint = (value: Point | undefined): value is Point =>
  !!value && Number.isFinite(value.x) && Number.isFinite(value.y);

export function decodeMarketAppointment(
  value: unknown,
): MarketAppointmentRecord | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  const v = value as Record<string, unknown>;
  if (
    v.version !== 1 ||
    !validDay(v.sourceDay) ||
    !validDay(v.day) ||
    v.day <= v.sourceDay ||
    !workday(v.sourceDay) ||
    !workday(v.day)
  )
    return;
  const base = { version: 1 as const, sourceDay: v.sourceDay, day: v.day };
  if (v.stage === "declined")
    return v.slot === undefined && v.rescheduled === undefined
      ? { ...base, stage: "declined" }
      : undefined;
  if (
    (v.stage === "scheduled" || v.stage === "cancelled" || v.stage === "met") &&
    validSlot(v.slot) &&
    typeof v.rescheduled === "boolean"
  )
    return {
      ...base,
      stage: v.stage,
      slot: v.slot,
      rescheduled: v.rescheduled,
    };
}

function inputState(i: MarketAppointmentInput) {
  const { scope, memory } = i;
  if (
    scope.mode !== "life" ||
    scope.destination !== "china" ||
    scope.world !== marketAppointment.world ||
    scope.role !== "logistics" ||
    !scope.preview
  )
    return;
  const clock = decodeLifeClock(i.clock);
  if (
    !clock ||
    !memory ||
    memory.id !== "market-first-paid-handoff" ||
    memory.npc !== marketAppointment.npc ||
    !validDay(memory.firstWorkDay) ||
    !workday(memory.firstWorkDay)
  )
    return;
  const calendar = readLifeCalendar(clock);
  if (memory.firstWorkDay >= calendar.day) return;
  const record = i.record === null ? null : decodeMarketAppointment(i.record);
  if (
    record === undefined ||
    (record &&
      (record.sourceDay < memory.firstWorkDay ||
        record.sourceDay >= calendar.day))
  )
    return;
  return { calendar, record, sourceDay: memory.firstWorkDay };
}

export function readMarketAppointment(i: MarketAppointmentInput) {
  const env = inputState(i);
  if (!env) return { state: "unavailable" } as const;
  const { calendar, record, sourceDay } = env;
  const nowDay = calendar.day,
    now = calendar.minuteOfDay;
  if (!record) {
    for (let shift = 0; shift <= 7; shift++) {
      const day = nowDay + shift;
      if (!validDay(day) || !workday(day)) continue;
      const slots = marketAppointment.slots.filter((s) => shift > 0 || s > now);
      if (slots.length)
        return { state: "offered", day, slots, sourceDay } as const;
    }
    return { state: "unavailable" } as const;
  }
  if (
    record.stage === "declined" ||
    record.stage === "cancelled" ||
    record.stage === "met"
  )
    return { state: record.stage, record } as const;
  if (
    nowDay > record.day ||
    (nowDay === record.day && now >= record.slot + marketAppointment.duration)
  )
    return { state: "expired", record } as const;
  const inside = nowDay === record.day && now >= record.slot;
  const actor = i.actor;
  const ready =
    inside &&
    actor?.id === marketAppointment.npc &&
    actor.world === marketAppointment.world &&
    actor.settled === true &&
    safePoint(actor.at) &&
    distance(actor.at, marketAppointment.actor) <= 0.05 &&
    safePoint(i.player) &&
    distance(i.player, marketAppointment.player) <= 0.35 &&
    distance(i.player, actor.at) <= 1.18;
  const slots =
    inside || record.rescheduled
      ? []
      : marketAppointment.slots.filter(
          (s) => s !== record.slot && (nowDay < record.day || s > now),
        );
  return {
    state: inside ? "window" : "scheduled",
    record,
    ready,
    slots,
  } as const;
}

export function advanceMarketAppointment(
  i: MarketAppointmentInput,
  action: MarketAppointmentAction,
): MarketAppointmentRecord | undefined {
  const view = readMarketAppointment(i);
  if (view.state === "offered") {
    if (action.day !== view.day) return;
    const base = {
      version: 1 as const,
      day: view.day,
      sourceDay: view.sourceDay,
    };
    if (action.type === "decline") return { ...base, stage: "declined" };
    if (action.type === "accept" && view.slots.includes(action.slot))
      return {
        ...base,
        stage: "scheduled",
        slot: action.slot,
        rescheduled: false,
      };
    return;
  }
  if (view.state !== "scheduled" && view.state !== "window") return;
  const { record } = view;
  if (
    action.type === "accept" ||
    action.type === "decline" ||
    action.day !== record.day ||
    action.expectedSlot !== record.slot
  )
    return;
  if (action.type === "cancel") return { ...record, stage: "cancelled" };
  if (action.type === "reschedule" && view.slots.includes(action.slot))
    return { ...record, slot: action.slot, rescheduled: true };
  if (action.type === "meet" && view.state === "window" && view.ready)
    return { ...record, stage: "met" };
}

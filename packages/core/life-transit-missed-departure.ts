import { decodeLifeClock, readLifeCalendar } from "./life-clock.ts";
import {
  lifeStationDemo,
  readLifeStationDeparture,
} from "./life-station-departures.ts";

export const missedDepartureTargets = {
  world: lifeStationDemo.world,
  board: lifeStationDemo.board,
  attendant: "he",
} as const;
type Scope = Readonly<{
  mode: string;
  destination: string;
  world: string;
  preview: boolean;
  layered: boolean;
}>;
type Slot = Readonly<{ day: number; minuteOfDay: number }>;
export type MissedDepartureRecord = Readonly<{
  version: 1;
  pinnedAt: number;
  departure: Slot;
  outcome: "pending" | "dismissed" | "confirmed";
  confirmed?: Readonly<{ at: number; next: Slot }>;
}>;
export type MissedDepartureAction =
  | {
      type: "leave-platform";
      portal: "east-street" | "back-airport" | "station-train-board";
    }
  | { type: "pin"; at: typeof missedDepartureTargets.board; departure: Slot }
  | {
      type: "dismiss";
      at:
        | typeof missedDepartureTargets.board
        | typeof missedDepartureTargets.attendant;
    }
  | {
      type: "confirm";
      at: typeof missedDepartureTargets.attendant;
      next: Slot;
    };
const demoScope = {
  mode: "life",
  destination: "china",
  world: lifeStationDemo.world,
  preview: true,
  layered: true,
  board: lifeStationDemo.board,
} as const;
const same = (a: Slot, b: Slot) =>
  a.day === b.day && a.minuteOfDay === b.minuteOfDay;

function slot(value: unknown): Slot | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  const { day, minuteOfDay } = value as Partial<Slot>;
  if (
    typeof day !== "number" ||
    !Number.isSafeInteger(day) ||
    day < 1 ||
    typeof minuteOfDay !== "number" ||
    !Number.isInteger(minuteOfDay) ||
    minuteOfDay < 0 ||
    minuteOfDay >= 1440
  )
    return;
  return { day, minuteOfDay };
}
export function decodeMissedDeparture(
  input: unknown,
): MissedDepartureRecord | undefined {
  if (!input || typeof input !== "object" || Array.isArray(input)) return;
  const value = input as Partial<MissedDepartureRecord>;
  const departure = slot(value.departure);
  if (
    value.version !== 1 ||
    !departure ||
    typeof value.pinnedAt !== "number" ||
    (value.outcome !== "pending" &&
      value.outcome !== "dismissed" &&
      value.outcome !== "confirmed")
  )
    return;
  const issued = readLifeStationDeparture(demoScope, {
    version: 1,
    elapsedMinutes: value.pinnedAt,
  });
  if (issued.state !== "scheduled" || !same(issued, departure)) return;
  const confirmed = value.confirmed;
  if (value.outcome === "confirmed") {
    const next = slot(confirmed?.next);
    if (
      !next ||
      typeof confirmed?.at !== "number" ||
      confirmed.at <= value.pinnedAt
    )
      return;
    const canonical = readLifeStationDeparture(demoScope, {
      version: 1,
      elapsedMinutes: confirmed.at,
    });
    const checkTime = decodeLifeClock({
      version: 1,
      elapsedMinutes: confirmed.at,
    });
    if (!checkTime || canonical.state !== "scheduled" || !same(canonical, next))
      return;
    const readTime = readLifeCalendar(checkTime);
    if (
      readTime.day < departure.day ||
      (readTime.day === departure.day &&
        readTime.minuteOfDay <= departure.minuteOfDay)
    )
      return;
    return {
      version: 1,
      pinnedAt: value.pinnedAt,
      departure,
      outcome: "confirmed",
      confirmed: { at: confirmed.at, next },
    };
  }
  if (confirmed !== undefined) return;
  return {
    version: 1,
    pinnedAt: value.pinnedAt,
    departure,
    outcome: value.outcome,
  };
}

/** Optional preview on the actual platform; never boards or validates a ticket. */
export function readMissedDeparture(
  scope: Scope,
  clock: unknown,
  input: unknown,
) {
  const canonical = readLifeStationDeparture(
    { ...scope, board: lifeStationDemo.board },
    clock,
  );
  if (canonical.state !== "scheduled")
    return {
      state: canonical.state === "unsupported" ? "closed" : "unavailable",
    } as const;
  const current = decodeLifeClock(clock)!;
  const saved = input === null ? null : decodeMissedDeparture(input);
  if (
    saved === undefined ||
    (saved && (saved.confirmed?.at ?? saved.pinnedAt) > current.elapsedMinutes)
  )
    return { state: "unavailable" } as const;
  const next: Slot = { day: canonical.day, minuteOfDay: canonical.minuteOfDay };
  const { day, minuteOfDay } = readLifeCalendar(current);
  // Limit this optional pilot to one solved/dismissed occurrence per in-game day
  // of the originally pinned departure; no hidden reroll or episode farming.
  if (!saved || (saved.outcome !== "pending" && day > saved.departure.day))
    return { state: "available", next } as const;
  if (saved.outcome === "confirmed" && saved.confirmed)
    return { state: "confirmed", next: saved.confirmed.next } as const;
  if (saved.outcome !== "pending") return { state: "dismissed" } as const;
  const due = saved.departure;
  if (day > due.day + 1) return { state: "available", next } as const;
  if (day > due.day || (day === due.day && minuteOfDay > due.minuteOfDay))
    return { state: "missed", next, record: saved } as const;
  return { state: "pinned", record: saved } as const;
}

export function advanceMissedDeparture(
  scope: Scope,
  clock: unknown,
  input: unknown,
  action: MissedDepartureAction,
) {
  const view = readMissedDeparture(scope, clock, input);
  if (view.state === "closed" || view.state === "unavailable") return view;
  if (
    view.state === "available" &&
    action?.type === "pin" &&
    action.at === missedDepartureTargets.board
  ) {
    const selected = slot(action.departure);
    if (!selected || !same(selected, view.next))
      return { state: "stale-departure", next: view.next } as const;
    return {
      state: "saved",
      value: {
        version: 1,
        pinnedAt: decodeLifeClock(clock)!.elapsedMinutes,
        departure: view.next,
        outcome: "pending",
      } satisfies MissedDepartureRecord,
    } as const;
  }
  if (
    action?.type === "leave-platform" &&
    (view.state === "pinned" || view.state === "missed") &&
    (action.portal === "east-street" ||
      action.portal === "back-airport" ||
      action.portal === "station-train-board")
  )
    return {
      state: "saved",
      value: {
        ...view.record,
        outcome: "dismissed",
      } satisfies MissedDepartureRecord,
    } as const;
  if (
    (view.state === "missed" || view.state === "pinned") &&
    action?.type === "dismiss" &&
    (action.at === missedDepartureTargets.board ||
      action.at === missedDepartureTargets.attendant)
  )
    return {
      state: "saved",
      value: {
        ...view.record,
        outcome: "dismissed",
      } satisfies MissedDepartureRecord,
    } as const;
  if (view.state === "missed") {
    if (
      action?.type === "confirm" &&
      action.at === missedDepartureTargets.attendant
    ) {
      const selected = slot(action.next);
      if (!selected || !same(selected, view.next))
        return { state: "stale-departure", next: view.next } as const;
      return {
        state: "saved",
        value: {
          ...view.record,
          outcome: "confirmed",
          confirmed: {
            at: decodeLifeClock(clock)!.elapsedMinutes,
            next: view.next,
          },
        } satisfies MissedDepartureRecord,
      } as const;
    }
  }
  return { state: "stale" } as const;
}

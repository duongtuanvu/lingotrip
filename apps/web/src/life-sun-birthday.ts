import { readLifeCalendar } from "../../../packages/core/life-clock.ts";
import { lifeWorldById } from "../../../packages/core/life-worlds.ts";
import { lifeSunBirthdayMarket } from "./life-sun-birthday-market.ts";
import { distance, type Point } from "../../../packages/core/world.ts";
import { lifeClockStorageKey, loadLifeClock } from "./life-clock-storage.ts";
import {
  findMarketAcquaintance,
  marketAcquaintanceKey,
} from "./life-market-acquaintance.ts";

export const lifeSunBirthday = lifeSunBirthdayMarket;
export const lifeSunBirthdayKey =
  "lingotrip:life:event:v1:china:sun-friendship-birthday";
export const lifeSunBirthdayGreeting = {
  zh: "生日快乐！",
  pinyin: "Shēngrì kuàilè!",
  vi: "Chúc mừng sinh nhật!",
} as const;

export type LifeSunBirthdayScope = Readonly<{
  mode: unknown;
  destination: unknown;
  world: unknown;
  role: unknown;
  preview: unknown;
}>;
export type LifeSunBirthdayPresence = LifeSunBirthdayScope &
  Readonly<{
    active: boolean;
    layered: boolean;
    navigating: boolean;
    sceneEpoch: number;
    player: Point;
    approach: Point;
    target: Point &
      Readonly<{ id: string; visible: boolean; settled: boolean }>;
  }>;
type Step = "offered" | "accepted" | "ready" | "declined" | "delivered";
type RecordBase = Readonly<{ version: 1; firstWorkDay: number }>;
type BirthdayRecord = RecordBase &
  (
    | Readonly<{ state: "declined"; declinedDay: number }>
    | Readonly<{ state: "accepted"; acceptedDay: number }>
    | Readonly<{ state: "ready"; acceptedDay: number; cardDay: number }>
    | Readonly<{
        state: "delivered";
        acceptedDay: number;
        cardDay: number;
        deliveredDay: number;
      }>
  );
export type LifeSunBirthdayView =
  | Readonly<{ state: "unavailable" }>
  | Readonly<{ state: Step; firstWorkDay: number; deliveredDay?: number }>;
export type LifeSunBirthdayAction = Readonly<{
  type: "accept" | "decline" | "choose-card" | "deliver";
  expected: Readonly<{ state: Step; firstWorkDay: number }>;
  sceneEpoch: number;
}>;
export type LifeSunBirthdayWrite =
  | LifeSunBirthdayView
  | Readonly<{ state: "invalid" | "changed" }>;
type IO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
const source = {
  destination: "china",
  world: lifeSunBirthday.world,
  role: "logistics",
} as const;
const walletKey = "lingotrip:life:wallet:v1:china";
const market = lifeWorldById(source.destination, source.world);

function inScope(scope: LifeSunBirthdayScope | undefined) {
  return (
    scope?.mode === "life" &&
    scope.destination === source.destination &&
    scope.world === source.world &&
    scope.role === source.role &&
    scope.preview === true
  );
}
function withinMarket(point: Point | undefined) {
  return (
    !!point &&
    !!market &&
    Number.isFinite(point.x) &&
    Number.isFinite(point.y) &&
    point.x >= 0 &&
    point.y >= 0 &&
    point.x <= market.width &&
    point.y <= market.height
  );
}
function validScene(
  action: LifeSunBirthdayAction,
  live: LifeSunBirthdayPresence | undefined,
) {
  if (
    !live ||
    !inScope(live) ||
    live.active !== true ||
    live.layered !== true ||
    live.navigating !== false ||
    live.sceneEpoch !== action.sceneEpoch ||
    live.target?.visible !== true ||
    live.target.settled !== true ||
    !withinMarket(live.target) ||
    !withinMarket(live.approach) ||
    !withinMarket(live.player) ||
    distance(live.player, live.approach) > 0.42 ||
    distance(live.player, live.target) > 1.24
  )
    return false;
  if (action.type === "choose-card")
    return (
      live.target.id === lifeSunBirthday.card &&
      distance(live.target, lifeSunBirthday.cardAt) <= 0.12 &&
      distance(live.approach, lifeSunBirthday.cardApproach) <= 0.12
    );
  return (
    live.target.id === lifeSunBirthday.npc &&
    distance(live.approach, live.target) <= 1.15
  );
}
const safe = (n: unknown): n is number =>
  typeof n === "number" && Number.isSafeInteger(n);
function parseRecord(
  raw: unknown,
  firstWorkDay: number,
  day: number,
): BirthdayRecord | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return;
  const saved = raw as Record<string, unknown>;
  if (saved.version !== 1 || saved.firstWorkDay !== firstWorkDay) return;
  const expectedKeys = (keys: readonly string[]) =>
    Object.keys(saved).length === keys.length + 3 &&
    keys.every((key) => Object.hasOwn(saved, key));
  const onOrAfter = (value: unknown, min: number): value is number =>
    safe(value) && value >= min && value <= day;
  if (saved.state === "declined") {
    if (
      expectedKeys(["declinedDay"]) &&
      onOrAfter(saved.declinedDay, firstWorkDay + 1)
    )
      return {
        version: 1,
        state: saved.state,
        firstWorkDay,
        declinedDay: saved.declinedDay,
      };
    return;
  }
  const acceptedDay = saved.acceptedDay;
  if (!onOrAfter(acceptedDay, firstWorkDay + 1)) return;
  if (saved.state === "accepted" && expectedKeys(["acceptedDay"]))
    return { version: 1, state: saved.state, firstWorkDay, acceptedDay };
  const cardDay = saved.cardDay;
  if (!onOrAfter(cardDay, acceptedDay)) return;
  if (saved.state === "ready" && expectedKeys(["acceptedDay", "cardDay"]))
    return {
      version: 1,
      state: saved.state,
      firstWorkDay,
      acceptedDay,
      cardDay,
    };
  const deliveredDay = saved.deliveredDay;
  if (
    saved.state === "delivered" &&
    expectedKeys(["acceptedDay", "cardDay", "deliveredDay"]) &&
    onOrAfter(deliveredDay, cardDay)
  )
    return {
      version: 1,
      state: saved.state,
      firstWorkDay,
      acceptedDay,
      cardDay,
      deliveredDay,
    };
}
function load(scope: LifeSunBirthdayScope | undefined, storage: IO) {
  if (!inScope(scope)) return;
  const savedClock = loadLifeClock(source, storage);
  if (savedClock.state !== "saved") return;
  const acquaintance = findMarketAcquaintance(source, storage);
  if (!acquaintance) return;
  const firstWorkDay = acquaintance.fact.firstWorkDay;
  const day = readLifeCalendar(savedClock.clock).day;
  if (day <= firstWorkDay) return;
  const raw = storage.getItem(lifeSunBirthdayKey);
  const record =
    raw === null ? undefined : parseRecord(JSON.parse(raw), firstWorkDay, day);
  if (raw !== null && !record) return;
  return { day, firstWorkDay, record };
}
function view(
  firstWorkDay: number,
  record?: BirthdayRecord,
): LifeSunBirthdayView {
  if (!record) return { state: "offered", firstWorkDay };
  return record.state === "delivered"
    ? { state: record.state, firstWorkDay, deliveredDay: record.deliveredDay }
    : { state: record.state, firstWorkDay };
}
export function readLifeSunBirthday(
  scope: LifeSunBirthdayScope | undefined,
  storage: IO,
): LifeSunBirthdayView {
  try {
    const live = load(scope, storage);
    return live
      ? view(live.firstWorkDay, live.record)
      : { state: "unavailable" };
  } catch {
    return { state: "unavailable" };
  }
}

export async function writeLifeSunBirthday(
  scope: LifeSunBirthdayScope | undefined,
  action: LifeSunBirthdayAction,
  storage: IO,
  locks: Locks | undefined,
  getPresence: () => LifeSunBirthdayPresence | undefined,
): Promise<LifeSunBirthdayWrite> {
  const clock = lifeClockStorageKey(source);
  if (!clock || !locks || !inScope(scope)) return { state: "unavailable" };
  if (
    !action ||
    !safe(action.sceneEpoch) ||
    action.sceneEpoch < 0 ||
    !safe(action.expected?.firstWorkDay) ||
    action.expected.firstWorkDay < 1
  )
    return { state: "invalid" };
  // Take an immutable copy before awaiting locks; old menu actions cannot act
  // on a new session or skip a stage, even in another open tab.
  const selected: LifeSunBirthdayAction = {
    ...action,
    expected: { ...action.expected },
  };
  try {
    return await locks.request(clock, () =>
      locks.request(walletKey, () =>
        locks.request(marketAcquaintanceKey, () =>
          locks.request(lifeSunBirthdayKey, (): LifeSunBirthdayWrite => {
            const live = load(scope, storage);
            if (!live || !validScene(selected, getPresence()))
              return { state: "unavailable" };
            const { day, firstWorkDay, record } = live;
            if (
              selected.expected.firstWorkDay !== firstWorkDay ||
              selected.expected.state !== (record?.state ?? "offered")
            )
              return { state: "changed" };
            const base = { version: 1, firstWorkDay } as const;
            let next: BirthdayRecord;
            if (!record && selected.type === "decline")
              next = { ...base, state: "declined", declinedDay: day };
            else if (!record && selected.type === "accept")
              next = { ...base, state: "accepted", acceptedDay: day };
            else if (
              record?.state === "accepted" &&
              selected.type === "choose-card"
            )
              next = { ...record, state: "ready", cardDay: day };
            else if (record?.state === "ready" && selected.type === "deliver")
              next = { ...record, state: "delivered", deliveredDay: day };
            else return { state: "invalid" };
            storage.setItem(lifeSunBirthdayKey, JSON.stringify(next));
            return view(firstWorkDay, next);
          }),
        ),
      ),
    );
  } catch {
    return { state: "unavailable" };
  }
}

import {
  decodeLifeClock,
  readLifeCalendar,
} from "../../../packages/core/life-clock.ts";
import { distance, type Point } from "../../../packages/core/world.ts";
import { lifeBadmintonCourt } from "./life-beihai-badminton-court.ts";

export const lifeBadmintonHours = {
  opensAt: 8 * 60,
  closesAt: 19 * 60,
} as const;
export const lifeBadmintonRallies = ["left", "right", "left"] as const;
export const lifeBadmintonReturnRadius = 0.38;
export type LifeBadmintonSide = (typeof lifeBadmintonRallies)[number];
export type LifeBadmintonOutcome = "returned" | "missed-zone";
export type LifeBadmintonSession = Readonly<{
  phase: "playing" | "completed" | "rested";
  /** Zero-based active rally when playing; at completion it equals the total. */
  rallyIndex: number;
  side?: LifeBadmintonSide;
  score: number;
  attempts: number;
  outcome?: LifeBadmintonOutcome;
}>;
export type LifeBadmintonPresence = Readonly<{
  mode: unknown;
  destination: unknown;
  world: unknown;
  preview: boolean;
  layered: boolean;
  active: boolean;
  visible: boolean;
  navigating: boolean;
  player: Point;
  target?: Readonly<Point & { id: string; visible: boolean }>;
}>;

export const lifeBadmintonInvite = {
  zh: "要不要一起打羽毛球？",
  pinyin: "Yào bu yào yìqǐ dǎ yǔmáoqiú?",
  vi: "Bạn có muốn chơi cầu lông cùng tôi không?",
} as const;

export const lifeBadmintonReturnCue = {
  left: {
    zh: "请到左边接球。",
    pinyin: "Qǐng dào zuǒbian jiē qiú.",
    vi: "Bạn hãy sang vạch bên trái để đón cầu nhé.",
  },
  right: {
    zh: "请到右边接球。",
    pinyin: "Qǐng dào yòubian jiē qiú.",
    vi: "Bạn hãy sang vạch bên phải để đón cầu nhé.",
  },
} as const;

export function isLifeBadmintonOpen(clock: unknown): boolean {
  const canonical = decodeLifeClock(clock);
  if (!canonical) return false;
  const minute = readLifeCalendar(canonical).minuteOfDay;
  return (
    minute >= lifeBadmintonHours.opensAt && minute < lifeBadmintonHours.closesAt
  );
}

function finite(point: Point | undefined): point is Point {
  return !!point && Number.isFinite(point.x) && Number.isFinite(point.y);
}

function isLive(
  p: LifeBadmintonPresence | undefined,
): p is LifeBadmintonPresence {
  return (
    p?.mode === "life" &&
    p.destination === "china" &&
    p.world === lifeBadmintonCourt.world &&
    p.preview === true &&
    p.layered === true &&
    p.active === true &&
    p.visible === true &&
    p.navigating === false &&
    finite(p.player)
  );
}

function playing(session: LifeBadmintonSession): boolean {
  return (
    session.phase === "playing" &&
    Number.isSafeInteger(session.rallyIndex) &&
    session.rallyIndex >= 0 &&
    session.rallyIndex < lifeBadmintonRallies.length &&
    session.side === lifeBadmintonRallies[session.rallyIndex] &&
    session.attempts === session.rallyIndex &&
    Number.isSafeInteger(session.score) &&
    session.score >= 0 &&
    session.score <= session.attempts
  );
}

/** Starts a free ephemeral training session. Clock and presence are read, never written. */
export function startLifeBadminton(
  clock: unknown,
  presence: LifeBadmintonPresence | undefined,
): LifeBadmintonSession | undefined {
  if (!isLifeBadmintonOpen(clock) || !isLive(presence)) return;
  const partner = presence.target;
  if (
    partner?.id !== lifeBadmintonCourt.npc ||
    partner.visible !== true ||
    !finite(partner) ||
    distance(partner, lifeBadmintonCourt.partner) > 0.12 ||
    distance(presence.player, lifeBadmintonCourt.npcApproach) >
      lifeBadmintonReturnRadius
  )
    return;
  return {
    phase: "playing",
    rallyIndex: 0,
    side: lifeBadmintonRallies[0],
    score: 0,
    attempts: 0,
  };
}

/** Shared by pointer and keyboard controls; the score still uses fresh live presence. */
export function lifeBadmintonReturnSide(
  point: Point | undefined,
): LifeBadmintonSide | undefined {
  if (!finite(point)) return;
  return (["left", "right"] as const).find(
    (side) =>
      distance(point, lifeBadmintonCourt.receive[side]) <=
      lifeBadmintonReturnRadius,
  );
}

/** Edge-triggered by the current rally. Animation and input device do not change the rules. */
export function returnLifeBadminton(
  session: LifeBadmintonSession,
  expectedRally: number,
  presence: LifeBadmintonPresence | undefined,
): LifeBadmintonSession {
  if (
    !playing(session) ||
    expectedRally !== session.rallyIndex ||
    !isLive(presence)
  )
    return session;
  const actual = lifeBadmintonReturnSide(presence.player);
  if (!actual) return session;
  const correct = actual === session.side;
  const rallyIndex = session.rallyIndex + 1;
  const base = {
    rallyIndex,
    score: session.score + (correct ? 1 : 0),
    attempts: rallyIndex,
    outcome: correct ? "returned" : "missed-zone",
  } as const;
  const side: LifeBadmintonSide | undefined = lifeBadmintonRallies[rallyIndex];
  return side
    ? { ...base, phase: "playing", side }
    : { ...base, phase: "completed" };
}

export function restLifeBadminton(
  session: LifeBadmintonSession,
): LifeBadmintonSession {
  if (!playing(session)) return session;
  const { rallyIndex, score, attempts, outcome } = session;
  return {
    phase: "rested",
    rallyIndex,
    score,
    attempts,
    ...(outcome ? { outcome } : {}),
  };
}

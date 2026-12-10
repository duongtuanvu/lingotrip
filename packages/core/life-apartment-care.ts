import { readApartmentLease } from "./life-apartment-lease.ts";
import {
  advanceLifeClock,
  decodeLifeClock,
  type LifeClock,
} from "./life-clock.ts";
import { lifeHome } from "./life-worlds.ts";

export const homeCareActions = Object.freeze({
  wash: Object.freeze({
    title: "Rửa mặt",
    hanzi: "洗脸",
    pinyin: "xǐ liǎn",
    minutes: 5,
    privacy: "closed-door",
  }),
  shower: Object.freeze({
    title: "Tắm",
    hanzi: "洗澡",
    pinyin: "xǐ zǎo",
    minutes: 15,
    privacy: "closed-door",
  }),
} as const);

type Scope = Readonly<{ mode: unknown; destination: unknown; world: unknown }>;
export type HomeCareAction = keyof typeof homeCareActions;
export type HomeCareQuote = Readonly<{
  action: HomeCareAction;
  leaseId: string;
  before: number;
  after: number;
}>;
export type HomeCareResult =
  | { ok: true; clock: LifeClock }
  | { ok: false; reason: "unavailable" | "changed" };

const home = { destination: "china", world: lifeHome.world } as const;
const allowed = (scope: Scope) =>
  scope.mode === "life" &&
  scope.destination === home.destination &&
  scope.world === home.world;

export function quoteHomeCare(
  scope: Scope,
  inventory: unknown,
  clock: unknown,
  action: unknown,
): HomeCareQuote | undefined {
  if (
    !allowed(scope) ||
    typeof action !== "string" ||
    !Object.hasOwn(homeCareActions, action)
  )
    return;
  const time = decodeLifeClock(clock);
  if (!time) return;
  const lease = readApartmentLease(home, inventory, time);
  if (!lease) return;
  const id = action as HomeCareAction;
  const after = time.elapsedMinutes + homeCareActions[id].minutes;
  if (!Number.isSafeInteger(after)) return;
  const next = advanceLifeClock(time, homeCareActions[id].minutes);
  if (readApartmentLease(home, inventory, next)?.id !== lease.id) return;
  return Object.freeze({
    action: id,
    leaseId: lease.id,
    before: time.elapsedMinutes,
    after,
  });
}

/** Pure clock candidate; preview must acquire the saved clock lock and verify live presence before storing it. */
export function confirmHomeCare(
  scope: Scope,
  inventory: unknown,
  clock: unknown,
  approved: HomeCareQuote,
): HomeCareResult {
  const expected =
    approved && quoteHomeCare(scope, inventory, clock, approved.action);
  if (!expected) return { ok: false, reason: "unavailable" };
  if (
    approved.leaseId !== expected.leaseId ||
    approved.before !== expected.before ||
    approved.after !== expected.after
  )
    return { ok: false, reason: "changed" };
  const time = decodeLifeClock(clock);
  if (!time) return { ok: false, reason: "unavailable" };
  return {
    ok: true,
    clock: advanceLifeClock(time, homeCareActions[expected.action].minutes),
  };
}

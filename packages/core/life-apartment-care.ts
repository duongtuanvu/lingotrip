import {
  compareHomeRoutineClock,
  planHomeRoutineClock,
  type HomeRoutineScope,
  type HomeRoutineResult,
  type HomeRoutineTerms,
} from "./life-home-routine-clock.ts";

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

export type HomeCareAction = keyof typeof homeCareActions;
export type HomeCareQuote = HomeRoutineTerms &
  Readonly<{ action: HomeCareAction }>;
export type HomeCareResult = HomeRoutineResult;

function planCare(
  scope: HomeRoutineScope,
  inventory: unknown,
  clock: unknown,
  action: unknown,
) {
  if (typeof action !== "string" || !Object.hasOwn(homeCareActions, action))
    return;
  const id = action as HomeCareAction;
  return planHomeRoutineClock(
    scope,
    inventory,
    clock,
    homeCareActions[id].minutes,
  );
}

export function quoteHomeCare(
  scope: HomeRoutineScope,
  inventory: unknown,
  clock: unknown,
  action: unknown,
): HomeCareQuote | undefined {
  const candidate = planCare(scope, inventory, clock, action);
  if (candidate)
    return Object.freeze({
      action: action as HomeCareAction,
      ...candidate.terms,
    });
}

/** Pure clock candidate; preview must acquire the saved clock lock and verify live presence before storing it. */
export function confirmHomeCare(
  scope: HomeRoutineScope,
  inventory: unknown,
  clock: unknown,
  approved: HomeCareQuote,
): HomeCareResult {
  return compareHomeRoutineClock(
    approved && planCare(scope, inventory, clock, approved.action),
    approved,
  );
}

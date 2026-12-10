import {
  compareHomeRoutineClock,
  planHomeRoutineClock,
  type HomeRoutineScope,
  type HomeRoutineTerms,
} from "./life-home-routine-clock.ts";

export const homeLaundry = Object.freeze({
  action: "wash-and-hang",
  title: "Giặt và phơi quần áo",
  minutes: 20,
  steps: Object.freeze([
    Object.freeze({
      title: "Giặt quần áo",
      hanzi: "洗衣服",
      pinyin: "xǐ yīfu",
    }),
    Object.freeze({
      title: "Phơi quần áo",
      hanzi: "晾衣服",
      pinyin: "liàng yīfu",
    }),
  ]),
} as const);
export type HomeLaundryQuote = HomeRoutineTerms &
  Readonly<{ action: typeof homeLaundry.action }>;

export function quoteHomeLaundry(
  scope: HomeRoutineScope,
  inventory: unknown,
  clock: unknown,
): HomeLaundryQuote | undefined {
  const candidate = planHomeRoutineClock(
    scope,
    inventory,
    clock,
    homeLaundry.minutes,
  );
  return (
    candidate &&
    Object.freeze({ ...candidate.terms, action: homeLaundry.action })
  );
}

export function confirmHomeLaundry(
  scope: HomeRoutineScope,
  inventory: unknown,
  clock: unknown,
  approved: HomeLaundryQuote,
) {
  return compareHomeRoutineClock(
    approved?.action === homeLaundry.action
      ? planHomeRoutineClock(scope, inventory, clock, homeLaundry.minutes)
      : undefined,
    approved,
  );
}

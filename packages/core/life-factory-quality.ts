import {
  decodeLifeClock,
  LIFE_MINUTES_PER_DAY,
  readLifeCalendar,
} from "./life-clock.ts";

export const factoryQualityTargets = {
  world: "factory-quality-lab",
  supervisor: "lin",
  bench: "label-check-bench",
} as const;
const allInspected = 0b1111;
const startMinute = 8 * 60;
const endMinute = 12 * 60;
const mismatchForDay = (day: number) => 1 + ((day - 1) % 4);

export const factoryQualityLanguage = {
  instruction: {
    zh: "请检查这四个纸箱。标签上的颜色应该都是红色。请告诉我有几个纸箱的标签颜色不对。",
    pinyin:
      "Qǐng jiǎnchá zhè sì ge zhǐxiāng. Biāoqiān shàng de yánsè yīnggāi dōu shì hóngsè. Qǐng gàosu wǒ yǒu jǐ ge zhǐxiāng de biāoqiān yánsè bú duì.",
    vi: "Bạn hãy kiểm tra bốn thùng giấy này. Trên cả bốn nhãn, màu ghi đúng phải là màu đỏ. Hãy báo cho tôi biết có bao nhiêu thùng giấy ghi sai màu trên nhãn.",
  },
  expectedLabel: { zh: "红色", pinyin: "hóngsè", vi: "màu đỏ" },
  mismatchedLabel: { zh: "蓝色", pinyin: "lánsè", vi: "màu xanh dương" },
  reports: {
    standard: {
      zh: "我检查了四个纸箱。有一个纸箱的标签颜色不对。应该是红色，标签上却写着蓝色。",
      pinyin:
        "Wǒ jiǎnchá le sì ge zhǐxiāng. Yǒu yí ge zhǐxiāng de biāoqiān yánsè bú duì. Yīnggāi shì hóngsè, biāoqiān shàng què xiězhe lánsè.",
      vi: "Tôi đã kiểm tra bốn thùng giấy. Có một thùng ghi sai màu trên nhãn. Nhãn phải ghi màu đỏ nhưng lại ghi màu xanh dương.",
    },
    alternative: {
      zh: "四个纸箱我都检查过了。三个纸箱的标签写的是红色，一个写的是蓝色。写着蓝色的那个标签不对。",
      pinyin:
        "Sì ge zhǐxiāng wǒ dōu jiǎnchá guo le. Sān ge zhǐxiāng de biāoqiān xiě de shì hóngsè, yí ge xiě de shì lánsè. Xiězhe lánsè de nà ge biāoqiān bú duì.",
      vi: "Tôi đã kiểm tra cả bốn thùng giấy. Nhãn của ba thùng ghi màu đỏ, nhãn của một thùng ghi màu xanh dương. Nhãn ghi màu xanh dương là nhãn sai.",
    },
  },
} as const;

type Spot =
  | typeof factoryQualityTargets.supervisor
  | typeof factoryQualityTargets.bench;
type BoxSlot = 1 | 2 | 3 | 4;
export type FactoryQualityAttempt = Readonly<{
  version: 1;
  day: number;
  inspectedMask: number;
}>;
export type FactoryQualityCompletion = Readonly<{
  version: 1;
  day: number;
  stage: "reported";
}>;
export type FactoryQualityAction =
  | { type: "receive"; at: Spot }
  | { type: "inspect"; at: Spot; box: BoxSlot }
  | {
      type: "report";
      at: Spot;
      total: number;
      mismatches: number;
      mismatchedBox: BoxSlot;
      reason: "wrong-label-color" | "damaged-box" | "missing-box";
      wording: keyof typeof factoryQualityLanguage.reports;
    };

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function validWorkday(day: unknown): day is number {
  return (
    typeof day === "number" &&
    Number.isSafeInteger(day) &&
    day >= 1 &&
    day - 1 <=
      Math.floor(
        (Number.MAX_SAFE_INTEGER - endMinute) / LIFE_MINUTES_PER_DAY,
      ) &&
    (day - 1) % 7 < 5
  );
}

/** Fictional in-game hours; never depends on device time. */
export function factoryQualityDay(context: unknown, clockInput: unknown) {
  if (
    !record(context) ||
    context.mode !== "life" ||
    context.destination !== "china" ||
    context.world !== factoryQualityTargets.world ||
    context.role !== "factory"
  )
    return;
  const clock = decodeLifeClock(clockInput);
  if (!clock) return;
  const { day, minuteOfDay } = readLifeCalendar(clock);
  return validWorkday(day) &&
    minuteOfDay >= startMinute &&
    minuteOfDay < endMinute
    ? day
    : undefined;
}
export function decodeFactoryQualityCompletion(
  input: unknown,
): FactoryQualityCompletion | undefined {
  if (
    !record(input) ||
    input.version !== 1 ||
    !validWorkday(input.day) ||
    input.stage !== "reported"
  )
    return;
  return { version: 1, day: input.day, stage: "reported" };
}
export function factoryQualitySample(day: number) {
  if (!validWorkday(day)) return;
  return ([1, 2, 3, 4] as const).map((box) => ({
    box,
    label:
      box === mismatchForDay(day)
        ? factoryQualityLanguage.mismatchedLabel
        : factoryQualityLanguage.expectedLabel,
  }));
}
export function decodeFactoryQualityAttempt(
  input: unknown,
): FactoryQualityAttempt | undefined {
  if (
    !record(input) ||
    input.version !== 1 ||
    !validWorkday(input.day) ||
    typeof input.inspectedMask !== "number" ||
    !Number.isInteger(input.inspectedMask) ||
    input.inspectedMask < 0 ||
    input.inspectedMask > allInspected
  )
    return;
  return { version: 1, day: input.day, inspectedMask: input.inspectedMask };
}

/** Return one persistable result only after all four inspections and a correct report. */
export function advanceFactoryQuality(
  context: unknown,
  clock: unknown,
  completedInput: unknown,
  attemptInput: unknown,
  action: FactoryQualityAction,
) {
  const day = factoryQualityDay(context, clock);
  if (!day) return { state: "closed" } as const;
  const completed =
    completedInput === null
      ? null
      : decodeFactoryQualityCompletion(completedInput);
  if (completed === undefined || (completed && completed.day > day))
    return { state: "unavailable" } as const;
  if (completed?.day === day) return { state: "already-reported" } as const;
  const attempt =
    attemptInput === null ? null : decodeFactoryQualityAttempt(attemptInput);
  if (attempt === undefined) return { state: "unavailable" } as const;
  if ((attempt && attempt.day !== day) || !record(action))
    return { state: "stale" } as const;

  const progress = (inspectedMask: number) =>
    ({
      state: "progress",
      attempt: {
        version: 1,
        day,
        inspectedMask,
      } satisfies FactoryQualityAttempt,
    }) as const;
  if (
    !attempt &&
    action.type === "receive" &&
    action.at === factoryQualityTargets.supervisor
  )
    return progress(0);
  if (!attempt) return { state: "stale" } as const;
  if (action.type === "inspect" && action.at === factoryQualityTargets.bench) {
    const box = action.box;
    if (box !== 1 && box !== 2 && box !== 3 && box !== 4)
      return { state: "stale" } as const;
    const bit = 1 << (box - 1);
    if (attempt.inspectedMask & bit)
      return { state: "already-inspected" } as const;
    return progress(attempt.inspectedMask | bit);
  }
  if (
    action.type === "report" &&
    action.at === factoryQualityTargets.supervisor
  ) {
    if (attempt.inspectedMask !== allInspected)
      return { state: "inspect-first" } as const;
    if (action.total !== 4 || action.mismatches !== 1)
      return { state: "wrong-count" } as const;
    if (action.mismatchedBox !== mismatchForDay(day))
      return { state: "wrong-box" } as const;
    if (action.reason !== "wrong-label-color")
      return { state: "wrong-reason" } as const;
    if (action.wording !== "standard" && action.wording !== "alternative")
      return { state: "stale" } as const;
    return {
      state: "completed",
      completion: {
        version: 1,
        day,
        stage: "reported",
      } satisfies FactoryQualityCompletion,
    } as const;
  }
  return { state: "stale" } as const;
}

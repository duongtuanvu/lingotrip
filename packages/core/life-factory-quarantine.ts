import {
  decodeFactoryQualityCompletion,
  factoryQualityDay,
  factoryQualityLanguage,
  factoryQualitySample,
  factoryQualityTargets,
} from "./life-factory-quality.ts";

export const factoryQuarantineTargets = {
  ...factoryQualityTargets,
  zone: "factory-quarantine-zone",
} as const;

export const factoryQuarantineLanguage = {
  instructions: {
    zh: "请把标签颜色写错的纸箱放到待处理区，然后回来告诉我。不要把这个纸箱发出去。",
    pinyin:
      "Qǐng bǎ biāoqiān yánsè xiě cuò de zhǐxiāng fàng dào dàichǔlǐqū, ránhòu huílái gàosu wǒ. Bú yào bǎ zhège zhǐxiāng fā chūqù.",
    vi: "Bạn hãy đặt thùng giấy có nhãn ghi sai màu vào khu vực chờ xử lý, rồi quay lại báo cho tôi. Đừng gửi thùng giấy này đi.",
  },
  report: {
    zh: "我已经把一个标签颜色不对的纸箱放在待处理区了。请问，接下来怎么处理？",
    pinyin:
      "Wǒ yǐjīng bǎ yí ge biāoqiān yánsè bú duì de zhǐxiāng fàng zài dàichǔlǐqū le. Qǐngwèn, jiēxiàlái zěnme chǔlǐ?",
    vi: "Tôi đã đặt một thùng giấy có nhãn ghi sai màu vào khu vực chờ xử lý. Xin hỏi, bước tiếp theo nên xử lý thế nào?",
  },
  alternateReport: {
    zh: "有一个纸箱的标签颜色不对，我先把它放在待处理区了。请您确认怎么处理。",
    pinyin:
      "Yǒu yí ge zhǐxiāng de biāoqiān yánsè bú duì, wǒ xiān bǎ tā fàng zài dàichǔlǐqū le. Qǐng nín quèrèn zěnme chǔlǐ.",
    vi: "Có một thùng giấy có nhãn ghi sai màu. Tôi đã đặt thùng đó vào khu vực chờ xử lý. Xin anh/chị xác nhận cách xử lý.",
  },
} as const;

const stages = ["received", "carrying", "parked", "reported"] as const;
type Stage = (typeof stages)[number];
type Slot = NonNullable<ReturnType<typeof factoryQualitySample>>[number]["box"];
type Target = Exclude<
  (typeof factoryQuarantineTargets)[keyof typeof factoryQuarantineTargets],
  typeof factoryQuarantineTargets.world
>;

export type FactoryQuarantineRecord = Readonly<{
  version: 1;
  day: number;
  box: Slot;
  stage: Stage;
}>;

export type FactoryQuarantineAction =
  | { type: "receive" | "park"; at: Target }
  | { type: "pick"; at: Target; box: Slot }
  | {
      type: "report";
      at: Target;
      decision: "ask-supervisor" | "release" | "relabel";
      wording?: "report" | "alternateReport";
    };

function object(input: unknown): input is Record<string, unknown> {
  return !!input && typeof input === "object" && !Array.isArray(input);
}

/** Reuse the exact same-day H15 sample; no new independent random draw. */
export function factoryQuarantineBox(day: number): Slot | undefined {
  return factoryQualitySample(day)?.find(
    ({ label }) => label.zh === factoryQualityLanguage.mismatchedLabel.zh,
  )?.box;
}

export function decodeFactoryQuarantine(
  input: unknown,
): FactoryQuarantineRecord | undefined {
  if (!object(input) || input.version !== 1 || typeof input.day !== "number")
    return;
  const box = factoryQuarantineBox(input.day);
  const stage = stages.find((value) => value === input.stage);
  if (box === undefined || box !== input.box || stage === undefined) return;
  return { version: 1, day: input.day, box, stage };
}

/**
 * A pure Life lesson. Only a successful transition supplies a new H19
 * snapshot. Keeping/parking a model carton does not write personal inventory.
 */
export function advanceFactoryQuarantine(
  context: unknown,
  clock: unknown,
  qualityCompletion: unknown,
  saved: unknown,
  action: FactoryQuarantineAction,
) {
  const day = factoryQualityDay(context, clock);
  if (day === undefined) return { state: "closed" } as const;
  if (decodeFactoryQualityCompletion(qualityCompletion)?.day !== day)
    return { state: "prerequisite" } as const;
  const record = saved === null ? null : decodeFactoryQuarantine(saved);
  if (record === undefined || (record && record.day > day))
    return { state: "unavailable" } as const;
  const stage = record?.day === day ? record.stage : undefined;
  if (stage === "reported") return { state: "already-reported" } as const;
  const box = factoryQuarantineBox(day);
  if (box === undefined) return { state: "unavailable" } as const;
  if (!object(action)) return { state: "stale" } as const;

  const next = (stage: Stage) =>
    ({
      state: "progress",
      value: { version: 1, day, box, stage } satisfies FactoryQuarantineRecord,
    }) as const;
  const { supervisor, bench, zone } = factoryQuarantineTargets;

  if (!stage && action.type === "receive" && action.at === supervisor)
    return next("received");
  if (stage === "received" && action.type === "pick" && action.at === bench)
    return action.box === box
      ? next("carrying")
      : ({ state: "wrong-box" } as const);
  if (stage === "carrying" && action.type === "park" && action.at === zone)
    return next("parked");
  if (action.type === "report" && action.at === supervisor) {
    if (stage === "received" || stage === "carrying")
      return { state: "park-first" } as const;
    if (stage === "parked") {
      if (action.decision === "release")
        return { state: "hold-do-not-release" } as const;
      if (action.decision === "relabel")
        return { state: "hold-do-not-relabel" } as const;
      if (
        action.decision === "ask-supervisor" &&
        (action.wording === "report" || action.wording === "alternateReport")
      )
        return next("reported");
    }
  }
  return { state: "stale" } as const;
}

import {
  decodeRetailSubstitute,
  retailDay,
  retailTargets,
  type RetailContext,
  type RetailSpot,
} from "./life-retail.ts";

export const retailRefusalId = "substitute-refusal-v1";
export const retailRefusalTargets = retailTargets;
export const retailRefusalLanguage = {
  request: {
    zh: "您好，我想买两瓶牛奶。",
    pinyin: "Nín hǎo, wǒ xiǎng mǎi liǎng píng niúnǎi.",
    vi: "Chào bạn, tôi muốn mua hai chai sữa.",
  },
  offer: {
    zh: "不好意思，牛奶卖完了。您要不要换成两瓶水？",
    pinyin:
      "Bù hǎoyìsi, niúnǎi mài wán le. Nín yào bu yào huàn chéng liǎng píng shuǐ?",
    vi: "Xin lỗi, cửa hàng đã hết sữa. Quý khách có muốn đổi sang hai chai nước không?",
  },
  refusal: {
    zh: "谢谢，不用了。我今天只想买牛奶。",
    pinyin: "Xièxie, bú yòng le. Wǒ jīntiān zhǐ xiǎng mǎi niúnǎi.",
    vi: "Cảm ơn, tôi không cần nước. Hôm nay tôi chỉ muốn mua sữa.",
  },
  confirm: {
    zh: "好的，这两瓶水不用买，您不用付钱。",
    pinyin: "Hǎo de, zhè liǎng píng shuǐ bú yòng mǎi, nín bú yòng fùqián.",
    vi: "Vâng, quý khách không mua hai chai nước này và không cần thanh toán.",
  },
  alternateConfirm: {
    zh: "明白了，这两瓶水不算在您的订单里，您不用付钱。",
    pinyin:
      "Míngbai le, zhè liǎng píng shuǐ bú suàn zài nín de dìngdān lǐ, nín bú yòng fùqián.",
    vi: "Tôi hiểu rồi. Hai chai nước này không được tính vào đơn của quý khách, và quý khách không cần thanh toán.",
  },
} as const;

const stages = [
  "requested",
  "stock-checked",
  "declined",
  "closed-no-sale",
] as const;
export type RetailRefusalRecord = Readonly<{
  version: 1;
  caseId: typeof retailRefusalId;
  day: number;
  stage: (typeof stages)[number];
}>;
export type RetailRefusalAction =
  | { type: "receive" | "check-stock"; at: RetailSpot }
  | {
      type: "offer";
      at: RetailSpot;
      choice: "two-water" | "one-water" | "milk-in-stock";
    }
  | {
      type: "confirm";
      at: RetailSpot;
      choice:
        | "confirm"
        | "alternateConfirm"
        | "charge-water"
        | "pack-water"
        | "confirm-one-water";
    };

export function decodeRetailRefusal(
  input: unknown,
): RetailRefusalRecord | undefined {
  if (!input || typeof input !== "object" || Array.isArray(input)) return;
  const { version, caseId, day, stage } = input as Partial<RetailRefusalRecord>;
  if (
    version !== 1 ||
    caseId !== retailRefusalId ||
    typeof day !== "number" ||
    !Number.isSafeInteger(day) ||
    day < 1 ||
    (day - 1) % 7 >= 5 ||
    stage === undefined ||
    !stages.includes(stage)
  )
    return;
  return { version, caseId, day, stage };
}

/** A second authored customer: the first H11 customer's consent is never reused. */
export function advanceRetailRefusal(
  context: RetailContext,
  time: unknown,
  expectedDay: number,
  original: unknown,
  input: unknown,
  action: RetailRefusalAction,
) {
  const day = retailDay(context, time);
  if (day === undefined || day !== expectedDay)
    return { state: "closed" } as const;
  const previous = decodeRetailSubstitute(original);
  if (previous?.stage !== "handed-over" || previous.startedDay > day)
    return { state: "prerequisite" } as const;
  const saved = input === null ? null : decodeRetailRefusal(input);
  if (
    saved === undefined ||
    (saved && (saved.day > day || saved.day < previous.startedDay))
  )
    return { state: "unavailable" } as const;
  if (saved?.stage === "closed-no-sale")
    return { state: "already-closed" } as const;
  const stage = saved?.day === day ? saved.stage : undefined;
  const update = (stage: RetailRefusalRecord["stage"]) =>
    ({
      state: "saved",
      value: {
        version: 1,
        caseId: retailRefusalId,
        day,
        stage,
      } satisfies RetailRefusalRecord,
    }) as const;

  if (
    !stage &&
    action?.type === "receive" &&
    action.at === retailTargets.manager
  )
    return update("requested");
  if (
    stage === "requested" &&
    action?.type === "check-stock" &&
    action.at === retailTargets.shelf
  )
    return update("stock-checked");
  if (
    stage === "stock-checked" &&
    action?.type === "offer" &&
    action.at === retailTargets.counter
  ) {
    if (action.choice === "milk-in-stock")
      return { state: "wrong-stock" } as const;
    if (action.choice === "one-water")
      return { state: "wrong-quantity" } as const;
    if (action.choice === "two-water") return update("declined");
  }
  if (
    stage === "declined" &&
    action?.type === "confirm" &&
    action.at === retailTargets.counter
  ) {
    if (action.choice === "pack-water" || action.choice === "charge-water")
      return { state: "customer-declined" } as const;
    if (action.choice === "confirm-one-water")
      return { state: "wrong-quantity" } as const;
    if (action.choice === "confirm" || action.choice === "alternateConfirm")
      return update("closed-no-sale");
  }
  return { state: "stale" } as const;
}

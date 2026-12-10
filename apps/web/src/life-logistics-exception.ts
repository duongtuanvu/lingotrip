import {
  logisticsTargets,
  type LogisticsContext,
  type LogisticsSpot,
} from "../../../packages/core/life-logistics-shift.ts";
import { inspectLogisticsCareer } from "./life-logistics-career.ts";

export const exceptionKey = "lingotrip:life:career:v1:china:dispatch-exception";
const stages = ["accepted", "held", "corrected", "approved"] as const;
type SavedStage = (typeof stages)[number];
export type ExceptionStage = "offered" | SavedStage;
type IO = Pick<Storage, "getItem" | "setItem">;
type Action = "accept" | "hold" | "check" | "approve";

export const dispatchException = {
  requested: "一袋白糖，五百克。",
  actual: "一袋白糖，二百五十克。",
  corrections: [
    { id: "ship", zh: "可以发货了。", pinyin: "Kěyǐ fāhuò le." },
    {
      id: "item",
      zh: "请把白糖换成盐。",
      pinyin: "Qǐng bǎ báitáng huàn chéng yán.",
    },
    {
      id: "weight",
      zh: "请把这袋白糖补到五百克。",
      pinyin: "Qǐng bǎ zhè dài báitáng bǔ dào wǔbǎi kè.",
    },
  ],
  reports: {
    ship: "Chưa được gửi hàng: phiếu yêu cầu 500 g, còn túi chỉ nặng 250 g.",
    item: "Tên hàng là đường trắng trên cả phiếu lẫn nhãn. Bạn cần sửa khối lượng, không phải đổi loại hàng.",
  },
} as const;

export function inspectLogisticsException(
  scope: LogisticsContext,
  io: IO,
): ExceptionStage | undefined {
  if (inspectLogisticsCareer(scope, io) !== "appointed") return;
  try {
    const raw = io.getItem(exceptionKey);
    if (raw === null) return "offered";
    const saved = JSON.parse(raw);
    if (saved?.version === 1 && stages.some((stage) => stage === saved.stage)) {
      return saved.stage as SavedStage;
    }
  } catch {
    // Never reset an unreadable or unsupported version.
  }
}

export async function advanceLogisticsException(
  scope: LogisticsContext,
  at: LogisticsSpot,
  action: Action,
  choice: string | undefined,
  io: IO,
  locks: Pick<LockManager, "request"> | undefined,
): Promise<"saved" | "blocked" | "unavailable" | "ship" | "item" | "weight"> {
  if (!locks) return "unavailable";
  try {
    return await locks.request(exceptionKey, () => {
      const stage = inspectLogisticsException(scope, io);
      let next: SavedStage;
      if (
        at === logisticsTargets.npc &&
        stage === "offered" &&
        action === "accept"
      ) {
        next = "accepted";
      } else if (
        at === logisticsTargets.station &&
        stage === "accepted" &&
        action === "hold"
      ) {
        if (choice === "ship" || choice === "item") return choice;
        if (choice !== "weight") return "blocked";
        next = "held";
      } else if (
        at === logisticsTargets.scale &&
        stage === "held" &&
        action === "check"
      ) {
        if (choice !== "500") return "weight";
        next = "corrected";
      } else if (
        at === logisticsTargets.npc &&
        stage === "corrected" &&
        action === "approve"
      ) {
        next = "approved";
      } else {
        return "blocked";
      }
      io.setItem(exceptionKey, JSON.stringify({ version: 1, stage: next }));
      return "saved";
    });
  } catch {
    return "unavailable";
  }
}

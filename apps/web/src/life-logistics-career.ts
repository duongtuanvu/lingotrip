import {
  createLifeClock,
  readLifeCalendar,
} from "../../../packages/core/life-clock.ts";
import {
  logisticsTargets,
  type LogisticsContext,
  type LogisticsSpot,
} from "../../../packages/core/life-logistics-shift.ts";
import { loadLifeClock } from "./life-clock-storage.ts";
import { logisticsWageFen } from "./life-logistics-storage.ts";
import { loadLifeWallet } from "./life-wallet-storage.ts";

export const logisticsCareerKey = "lingotrip:life:career:v1:china:order-check";
type IO = Pick<Storage, "getItem" | "setItem">;
type Stage = "invited" | "accepted" | "verified" | "appointed";
const keyPattern = /^life-wage-logistics-day-([1-9]\d{0,12})$/u;
const states = ["accepted", "verified", "appointed"] as const;

export const orderCheck = {
  line: "请核对货物名称和重量。",
  pinyin: "Qǐng héduì huòwù míngchēng hé zhòngliàng.",
  options: [
    { id: "quantity", text: "Bạn hãy đếm số túi hàng và kiểm tra giá bán." },
    { id: "order", text: "Bạn hãy đối chiếu tên hàng và khối lượng." },
    { id: "dropoff", text: "Bạn hãy ghi tên người nhận và địa chỉ giao hàng." },
  ],
  correct: "order",
} as const;

function observeCareer(
  scope: LogisticsContext,
  io: IO,
): { stage: Stage; receipt: string } | undefined {
  if (
    scope.destination !== "china" ||
    scope.world !== logisticsTargets.world ||
    scope.role !== "logistics"
  )
    return;
  try {
    const scopeForSave = { destination: "china", world: scope.world } as const;
    const loaded = loadLifeClock(scopeForSave, io);
    if (loaded.state !== "saved" && loaded.state !== "empty") return;
    const day = readLifeCalendar(
      loaded.state === "saved" ? loaded.clock : createLifeClock(480),
    ).day;
    const wallet = loadLifeWallet(scopeForSave, io);
    if (wallet.state !== "saved") return;
    const raw = io.getItem(logisticsCareerKey);
    const saved = raw === null ? undefined : JSON.parse(raw);
    if (
      raw !== null &&
      (saved?.version !== 1 ||
        typeof saved.receipt !== "string" ||
        !states.some((s) => s === saved.state))
    )
      return;
    const receipt = wallet.inventory.wallet.find(({ id, deltaFen }) => {
      if ((saved && saved.receipt !== id) || deltaFen !== logisticsWageFen)
        return false;
      const earned = Number(keyPattern.exec(id)?.[1] ?? 0);
      return earned > 0 && earned <= day && (earned - 1) % 7 < 5;
    })?.id;
    return receipt
      ? { receipt, stage: saved ? (saved.state as Stage) : "invited" }
      : undefined;
  } catch {
    return;
  }
}

export function inspectLogisticsCareer(scope: LogisticsContext, io: IO) {
  return observeCareer(scope, io)?.stage;
}

export async function advanceLogisticsCareer(
  scope: LogisticsContext,
  at: LogisticsSpot,
  action: "accept" | "confirm" | "finish",
  choice: string | undefined,
  io: IO,
  locks: Pick<LockManager, "request"> | undefined,
): Promise<"saved" | "wrong" | "unavailable"> {
  if (!locks) return "unavailable";
  try {
    return await locks.request(logisticsCareerKey, () => {
      const observed = observeCareer(scope, io);
      if (!observed) return "unavailable";
      const { stage: state, receipt } = observed;
      const next =
        action === "accept" &&
        state === "invited" &&
        at === logisticsTargets.npc
          ? "accepted"
          : action === "confirm" &&
              state === "accepted" &&
              at === logisticsTargets.scale
            ? "verified"
            : action === "finish" &&
                state === "verified" &&
                at === logisticsTargets.npc
              ? "appointed"
              : undefined;
      if (!next) return "unavailable";
      if (next === "verified" && choice !== orderCheck.correct) return "wrong";
      io.setItem(
        logisticsCareerKey,
        JSON.stringify({ version: 1, receipt, state: next }),
      );
      return "saved";
    });
  } catch {
    return "unavailable";
  }
}

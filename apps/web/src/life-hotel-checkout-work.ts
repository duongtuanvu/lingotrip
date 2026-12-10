import type { LifeCharacter } from "../../../packages/core/life-character.ts";
import { lifeHotelTrainingTarget } from "../../../packages/core/life-hotel-training.ts";
import { readLifeNpcMemory } from "../../../packages/core/life-npc-memory.ts";
import { loadLifeWallet } from "./life-wallet-storage.ts";
import type { LifeClockScope } from "./life-clock-storage.ts";

export const hotelCheckoutWorkKey =
  "lingotrip:life:career:v1:china:hotel-checkout";
export type CheckoutWorkStage = "clarify" | "request-card" | "completed";
export type CheckoutWorkContext = LifeClockScope & {
  role: LifeCharacter["role"];
};
type StorageIO = Pick<Storage, "getItem" | "setItem">;
type Progress = {
  state: "ready";
  stage: CheckoutWorkStage;
  trainingDay: number;
};
type Result = Progress | { state: "locked" | "invalid" | "unavailable" };
type WriteResult = Result | { state: "changed" };

export function readHotelCheckoutWork(
  scope: CheckoutWorkContext,
  storage: StorageIO,
): Result {
  if (
    scope.role !== "hospitality" ||
    scope.destination !== "china" ||
    scope.world !== lifeHotelTrainingTarget.world
  )
    return { state: "locked" };

  const wallet = loadLifeWallet(scope, storage);
  const memory =
    wallet.state === "saved" &&
    readLifeNpcMemory(
      {
        mode: "life",
        destination: scope.destination,
        world: scope.world,
        npc: lifeHotelTrainingTarget.npc,
      },
      wallet.inventory,
    );
  if (!memory)
    return { state: wallet.state === "unavailable" ? "unavailable" : "locked" };

  let raw: string | null;
  try {
    raw = storage.getItem(hotelCheckoutWorkKey);
  } catch {
    return { state: "unavailable" };
  }
  const trainingDay = memory.firstPracticeDay;
  if (raw === null) return { state: "ready", stage: "clarify", trainingDay };
  try {
    const saved = JSON.parse(raw);
    if (
      saved?.version !== 1 ||
      saved.trainingDay !== trainingDay ||
      !(saved.stage === "request-card" || saved.stage === "completed")
    )
      return { state: "invalid" };
    return { state: "ready", stage: saved.stage, trainingDay };
  } catch {
    return { state: "invalid" };
  }
}

export async function advanceHotelCheckoutWork(
  scope: CheckoutWorkContext,
  expectedStage: Exclude<CheckoutWorkStage, "completed">,
  choice: "clarify-intent" | "return-card",
  storage: StorageIO,
  locks: Pick<LockManager, "request"> | undefined,
): Promise<WriteResult> {
  if (!locks) return { state: "unavailable" };
  try {
    return await locks.request(hotelCheckoutWorkKey, () => {
      const current = readHotelCheckoutWork(scope, storage);
      if (current.state !== "ready") return current;
      if (current.stage !== expectedStage) return { state: "changed" } as const;
      const stage =
        expectedStage === "clarify" && choice === "clarify-intent"
          ? "request-card"
          : expectedStage === "request-card" && choice === "return-card"
            ? "completed"
            : undefined;
      if (!stage) return { state: "changed" } as const;
      storage.setItem(
        hotelCheckoutWorkKey,
        JSON.stringify({ version: 1, trainingDay: current.trainingDay, stage }),
      );
      return { ...current, stage };
    });
  } catch {
    return { state: "unavailable" };
  }
}

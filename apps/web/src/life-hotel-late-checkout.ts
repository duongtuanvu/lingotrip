import {
  nextLateCheckoutStage,
  type LateCheckoutAction,
  type LateCheckoutStage,
} from "../../../packages/core/life-hotel-late-checkout.ts";
import {
  readHotelCheckoutWork,
  type CheckoutWorkContext,
} from "./life-hotel-checkout-work.ts";

export const lateCheckoutKey =
  "lingotrip:life:career:v1:china:hotel-late-checkout";
type IO = Pick<Storage, "getItem" | "setItem">;
type Ready = { state: "ready"; stage: LateCheckoutStage; trainingDay: number };
type View = Ready | { state: "locked" | "unavailable" | "invalid" };

export function readHotelLateCheckout(
  scope: CheckoutWorkContext,
  storage: IO,
): View {
  const checkout = readHotelCheckoutWork(scope, storage);
  if (checkout.state !== "ready") return checkout;
  if (checkout.stage !== "completed") return { state: "locked" };
  let raw: string | null;
  try {
    raw = storage.getItem(lateCheckoutKey);
  } catch {
    return { state: "unavailable" };
  }
  if (raw === null)
    return {
      state: "ready",
      stage: "available",
      trainingDay: checkout.trainingDay,
    };
  try {
    const saved = JSON.parse(raw);
    if (
      saved?.version !== 1 ||
      saved.trainingDay !== checkout.trainingDay ||
      !(
        saved.stage === "requested" ||
        saved.stage === "policy-read" ||
        saved.stage === "completed"
      )
    )
      return { state: "invalid" };
    return {
      state: "ready",
      stage: saved.stage,
      trainingDay: checkout.trainingDay,
    };
  } catch {
    return { state: "invalid" };
  }
}

export async function writeHotelLateCheckout(
  scope: CheckoutWorkContext,
  before: LateCheckoutStage,
  action: LateCheckoutAction,
  storage: IO,
  locks: Pick<LockManager, "request"> | undefined,
): Promise<View | { state: "wrong" | "changed" }> {
  if (!locks) return { state: "unavailable" };
  try {
    return await locks.request(lateCheckoutKey, () => {
      const view = readHotelLateCheckout(scope, storage);
      if (view.state !== "ready") return view;
      if (view.stage !== before) return { state: "changed" } as const;
      const result = nextLateCheckoutStage(view.stage, action);
      if (result.state !== "saved") return result;
      storage.setItem(
        lateCheckoutKey,
        JSON.stringify({
          version: 1,
          trainingDay: view.trainingDay,
          stage: result.stage,
        }),
      );
      return { ...view, stage: result.stage };
    });
  } catch {
    return { state: "unavailable" };
  }
}

import { useMapActions } from "./visual-defaults.ts";
import type { InventoryState } from "../../../packages/core/inventory.ts";
import { usesMarketFloor } from "./market-floor-plan.ts";
import { marketAppleOffer } from "./market-shop.ts";

export const marketOrderScale = "market-scale";
export const marketOrderPacking = "packing-station";

export function canPlayMarketOrder(world: string, search: string) {
  return usesMarketFloor(world, search) && useMapActions(search);
}

/** The weight is a deterministic sample for this stall, not a real-world conversion. */
export function marketOrderGrams(quantity: number) {
  return quantity * 210;
}

export function isAppleQuantity(quantity: unknown): quantity is number {
  return (
    typeof quantity === "number" &&
    Number.isSafeInteger(quantity) &&
    quantity >= 1 &&
    quantity <= 5
  );
}

export type AppleOrder =
  | { phase: "weigh" | "pack" | "pay"; quantity: number }
  | { phase: "paid"; quantity: number; receipt: string };

export function readAppleOrder(
  raw: unknown,
  stock: InventoryState,
): AppleOrder | undefined {
  if (
    !raw ||
    typeof raw !== "object" ||
    !("phase" in raw) ||
    !("quantity" in raw) ||
    !isAppleQuantity(raw.quantity)
  )
    return;
  const quantity = raw.quantity;
  const phase = raw.phase;
  if (phase === "weigh" || phase === "pack" || phase === "pay")
    return { phase, quantity };
  if (
    phase === "paid" &&
    "receipt" in raw &&
    typeof raw.receipt === "string" &&
    /^market-apple-buy-\d+$/.test(raw.receipt)
  ) {
    const receipt = raw.receipt;
    if (
      stock.wallet.some(
        (entry) =>
          entry.id === receipt &&
          entry.deltaFen === -quantity * marketAppleOffer.unitFen,
      )
    )
      return { phase, quantity, receipt };
  }
}

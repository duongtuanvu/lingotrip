import { transactInventory, type InventoryState } from "./inventory.ts";
import type { LifeDestination } from "./life-character.ts";

/** IDs identify the underlying occurrence, not a button click or a retry. */
export type LifeWalletEntry =
  | Readonly<{ kind: "wage"; shiftId: string; amountFen: number }>
  | Readonly<{ kind: "expense"; expenseId: string; amountFen: number }>;

const keyPattern = /^[a-z0-9][a-z0-9-]{0,50}$/u;

/**
 * Post to an inventory snapshot owned by Life. Callers must not pass a Travel
 * inventory or persist the resulting state in a Travel slot.
 *
 * No second ledger or balance is created: validation, bounds and idempotency
 * are enforced by the existing integer-fen inventory transaction engine.
 */
export function postLifeWalletEntry(
  destination: LifeDestination,
  lifeInventory: InventoryState,
  entry: LifeWalletEntry,
) {
  if (destination !== "china" || lifeInventory?.journey !== "beijing" || !entry)
    return { ok: false, reason: "invalid" } as const;

  const kind = entry.kind;
  if (kind !== "wage" && kind !== "expense")
    return { ok: false, reason: "invalid" } as const;

  const key = entry.kind === "wage" ? entry.shiftId : entry.expenseId;
  if (typeof key !== "string" || !keyPattern.test(key))
    return { ok: false, reason: "invalid" } as const;

  return transactInventory(lifeInventory, {
    id: `life-${kind}-${key}`,
    type: kind === "wage" ? "credit" : "debit",
    fen: entry.amountFen,
  });
}

import { readInventory } from "../../../packages/core/inventory.ts";
import {
  decodeLifeClock,
  readLifeCalendar,
} from "../../../packages/core/life-clock.ts";

type Scope = Readonly<{ mode: unknown; destination: unknown; world: unknown }>;
type Venue = "cafe" | "bistro";
type Catalog = Readonly<Record<string, { readonly amountFen: number }>>;
type DrinkPhase = "ordered" | "picked-up" | "drunk" | "bill" | "paid";
type Identity = { readonly version: 1; readonly id: string };
export type LifeRefreshmentVisit<DrinkId extends string> =
  | (Identity & { readonly phase: "menu" })
  | (Identity & {
      readonly phase: DrinkPhase;
      readonly drinkId: DrinkId;
    });
export type LifeRefreshmentVisitAction<DrinkId extends string> =
  | { type: "order"; drinkId: DrinkId }
  | { type: "pickup" | "drink" | "request-bill" };
export type LifeRefreshmentBill = Readonly<{
  billId: string;
  amountFen: number;
}>;
export type LifeRefreshmentTerms = LifeRefreshmentBill &
  Readonly<{
    expenseId: string;
    receiptId: string;
  }>;
export type LifeRefreshmentSettlement<DrinkId extends string> =
  | { state: "not-billed" | "inconsistent" }
  | { state: "due"; terms: LifeRefreshmentTerms }
  | {
      state: "recoverable" | "paid";
      terms: LifeRefreshmentTerms;
      visit: LifeRefreshmentVisit<DrinkId>;
    };

const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;

function object(value: unknown): Record<string, unknown> | undefined {
  return !!value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}
function exactKeys(row: Record<string, unknown>, keys: readonly string[]) {
  return (
    Object.keys(row).length === keys.length &&
    keys.every((key) => Object.hasOwn(row, key))
  );
}
/** A schedule governs starting an order only, not completing or recovering an existing receipt. */
export function isLifeRefreshmentWindowOpen(
  { opensAt, closesAt }: Readonly<{ opensAt: number; closesAt: number }>,
  clock: unknown,
): boolean {
  const time = decodeLifeClock(clock);
  if (!time) return false;
  const { minuteOfDay } = readLifeCalendar(time);
  return minuteOfDay >= opensAt && minuteOfDay < closesAt;
}

/** Instantiate once with an authored catalog (not request data). Each venue gets an independent scope and receipt namespace. */
export function createLifeRefreshmentRules<const M extends Catalog>(
  venue: Venue,
  menu: M,
) {
  type DrinkId = keyof M & string;
  const world = `beijing-life-${venue}`;
  function matches(scope: Scope | undefined) {
    return (
      scope?.mode === "life" &&
      scope.destination === "china" &&
      scope.world === world
    );
  }
  function knowsDrink(value: unknown): value is DrinkId {
    return typeof value === "string" && Object.hasOwn(menu, value);
  }
  function createVisit(
    scope: Scope,
    id: unknown,
  ): LifeRefreshmentVisit<DrinkId> | undefined {
    if (!matches(scope) || typeof id !== "string" || !uuid.test(id)) return;
    return { version: 1, id, phase: "menu" };
  }

  function readVisit(
    scope: Scope,
    raw: unknown,
  ): LifeRefreshmentVisit<DrinkId> | undefined {
    const row = object(raw);
    if (
      !matches(scope) ||
      !row ||
      row.version !== 1 ||
      typeof row.id !== "string" ||
      !uuid.test(row.id)
    )
      return;
    const base = { version: 1 as const, id: row.id };
    if (row.phase === "menu")
      return exactKeys(row, ["version", "id", "phase"])
        ? { ...base, phase: "menu" }
        : undefined;
    if (
      (row.phase === "ordered" ||
        row.phase === "picked-up" ||
        row.phase === "drunk" ||
        row.phase === "bill" ||
        row.phase === "paid") &&
      knowsDrink(row.drinkId) &&
      exactKeys(row, ["version", "id", "phase", "drinkId"])
    )
      return { ...base, phase: row.phase, drinkId: row.drinkId };
  }

  /** Ordering and picking up are separate; guest actions cannot change the Life wallet. */
  function advanceVisit(
    scope: Scope,
    raw: unknown,
    action: unknown,
  ): LifeRefreshmentVisit<DrinkId> | undefined {
    const visit = readVisit(scope, raw);
    const command = object(action);
    if (!visit || !command) return;
    if (command.type === "order")
      return visit.phase === "menu" &&
        exactKeys(command, ["type", "drinkId"]) &&
        knowsDrink(command.drinkId)
        ? { ...visit, phase: "ordered", drinkId: command.drinkId }
        : undefined;
    if (!exactKeys(command, ["type"])) return;
    switch (command.type) {
      case "pickup":
        if (visit.phase === "ordered") return { ...visit, phase: "picked-up" };
        return;
      case "drink":
        if (visit.phase === "picked-up") return { ...visit, phase: "drunk" };
        return;
      case "request-bill":
        if (visit.phase === "drunk") return { ...visit, phase: "bill" };
        return;
      default:
        return;
    }
  }

  /** Amounts are read from the authored menu, never accepted from saved visits or UI commands. */
  function readBill(
    scope: Scope,
    raw: unknown,
  ): LifeRefreshmentBill | undefined {
    const visit = readVisit(scope, raw);
    if (!visit || (visit.phase !== "bill" && visit.phase !== "paid")) return;
    return {
      billId: `${venue}-${visit.id}`,
      amountFen: menu[visit.drinkId].amountFen,
    };
  }

  /**
   * Resolve paid status against the trusted Life wallet after validation. A
   * recoverable bill already has its one debit and must never charge again.
   */
  function inspectSettlement(
    scope: Scope,
    raw: unknown,
    inventory: unknown,
  ): LifeRefreshmentSettlement<DrinkId> {
    const visit = readVisit(scope, raw);
    const wallet = readInventory(inventory, "beijing");
    if (!visit || !wallet || wallet.openingFen !== 0)
      return { state: "inconsistent" };
    const expenseId = `${venue}-${visit.id}`;
    const receiptId = `life-expense-${expenseId}`;
    const receipt = wallet.wallet.find(({ id }) => id === receiptId);
    if (visit.phase !== "bill" && visit.phase !== "paid")
      return {
        state: wallet.applied.includes(receiptId)
          ? "inconsistent"
          : "not-billed",
      };

    const amountFen = menu[visit.drinkId].amountFen;
    const terms = { billId: expenseId, expenseId, receiptId, amountFen };
    if (!receipt)
      return visit.phase === "paid" || wallet.applied.includes(receiptId)
        ? { state: "inconsistent" }
        : { state: "due", terms };
    if (receipt.deltaFen !== -amountFen) return { state: "inconsistent" };
    return visit.phase === "paid"
      ? { state: "paid", terms, visit }
      : { state: "recoverable", terms, visit: { ...visit, phase: "paid" } };
  }

  return {
    knowsDrink,
    createVisit,
    readVisit,
    advanceVisit,
    readBill,
    inspectSettlement,
  };
}

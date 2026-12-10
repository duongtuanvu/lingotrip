import { readInventory } from "../../../packages/core/inventory.ts";
import {
  advanceRestaurantMeal,
  createRestaurantMeal,
  readRestaurantMeal,
  restaurantMealBill,
  restaurantMealMenu,
  type RestaurantDishId,
  type RestaurantMeal,
  type RestaurantMealAction,
} from "./restaurant-meal.ts";
import { isPilotSeat, type PilotSeatId } from "./restaurant-seat.ts";

export const lifeRestaurantDiningScope = {
  mode: "life",
  destination: "china",
  world: "restaurant",
} as const;
export const lifeRestaurantDiningStorageKey =
  "lingotrip:life:restaurant-dining:v1:china";

type Scope = Readonly<{
  mode: unknown;
  destination: unknown;
  world: unknown;
}>;
export type LifeRestaurantVisit = Readonly<{
  version: 1;
  seatId: PilotSeatId;
  meal: RestaurantMeal;
}>;
export type LifeRestaurantDiningTerms = Readonly<{
  billId: string;
  expenseId: string;
  receiptId: string;
  amountFen: number;
}>;
export type LifeRestaurantSettlement =
  | { state: "not-billed" | "inconsistent" }
  | { state: "due"; terms: LifeRestaurantDiningTerms }
  | {
      state: "recoverable" | "paid";
      terms: LifeRestaurantDiningTerms;
      visit: LifeRestaurantVisit;
    };

function matchesScope(scope: Scope) {
  return (
    scope?.mode === lifeRestaurantDiningScope.mode &&
    scope.destination === lifeRestaurantDiningScope.destination &&
    scope.world === lifeRestaurantDiningScope.world
  );
}

function record(raw: unknown): Record<string, unknown> | undefined {
  return raw && typeof raw === "object" && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : undefined;
}

function exactKeys(row: Record<string, unknown>, keys: readonly string[]) {
  return (
    Object.keys(row).length === keys.length &&
    keys.every((key) => Object.hasOwn(row, key))
  );
}

export function readLifeRestaurantVisit(
  scope: Scope,
  raw: unknown,
): LifeRestaurantVisit | undefined {
  if (!matchesScope(scope)) return;
  const row = record(raw);
  if (
    !row ||
    !exactKeys(row, ["version", "seatId", "meal"]) ||
    row.version !== 1 ||
    typeof row.seatId !== "string" ||
    !isPilotSeat(row.seatId)
  )
    return;
  const input = record(row.meal);
  const meal = readRestaurantMeal(input);
  if (
    !input ||
    !meal ||
    !exactKeys(
      input,
      "dishId" in meal
        ? ["version", "id", "phase", "dishId"]
        : ["version", "id", "phase"],
    )
  )
    return;
  return { version: 1, seatId: row.seatId, meal };
}

export function createLifeRestaurantVisit(
  scope: Scope,
  seatId: unknown,
  id: unknown,
): LifeRestaurantVisit | undefined {
  if (
    !matchesScope(scope) ||
    typeof seatId !== "string" ||
    !isPilotSeat(seatId) ||
    typeof id !== "string"
  )
    return;
  try {
    return { version: 1, seatId, meal: createRestaurantMeal(id) };
  } catch {
    return;
  }
}

function readGuestAction(
  raw: unknown,
): Exclude<RestaurantMealAction, { type: "payment-confirmed" }> | undefined {
  const action = record(raw);
  if (!action) return;
  switch (action.type) {
    case "call-server":
    case "serve":
    case "eat":
    case "request-bill":
      if (exactKeys(action, ["type"])) return { type: action.type };
      return;
    case "order":
      if (
        exactKeys(action, ["type", "dishId"]) &&
        typeof action.dishId === "string" &&
        Object.hasOwn(restaurantMealMenu, action.dishId)
      )
        return { type: "order", dishId: action.dishId as RestaurantDishId };
      return;
    default:
      return;
  }
}

/** UI actions cannot confirm payment; only a matching Life receipt can. */
export function advanceLifeRestaurantVisit(
  scope: Scope,
  raw: unknown,
  action: unknown,
): LifeRestaurantVisit | undefined {
  const visit = readLifeRestaurantVisit(scope, raw);
  const next = readGuestAction(action);
  if (!visit || !next) return;
  const meal = advanceRestaurantMeal(visit.meal, next);
  if (meal === visit.meal) return;
  return { ...visit, meal };
}

/**
 * Inspect the authoritative Life inventory, never the Travel ledger. A wallet
 * commit may succeed before saving a paid visit; its exact receipt recovers it.
 * The storage caller is responsible for providing its verified Life slot.
 */
export function inspectLifeRestaurantSettlement(
  scope: Scope,
  raw: unknown,
  inventory: unknown,
): LifeRestaurantSettlement {
  const visit = readLifeRestaurantVisit(scope, raw);
  const wallet = readInventory(inventory, "beijing");
  if (!visit || !wallet || wallet.openingFen !== 0)
    return { state: "inconsistent" };
  const expenseId = `dining-${visit.meal.id}`;
  const receiptId = `life-expense-${expenseId}`;
  const receipt = wallet.wallet.find(({ id }) => id === receiptId);
  const bill = restaurantMealBill(visit.meal);
  if (!receipt) {
    if (wallet.applied.includes(receiptId) || visit.meal.phase === "paid")
      return { state: "inconsistent" };
    if (!bill) return { state: "not-billed" };
  } else if (!bill || receipt.deltaFen !== -bill.amountFen) {
    return { state: "inconsistent" };
  }
  if (!bill) return { state: "not-billed" };

  const terms = {
    billId: bill.id,
    expenseId,
    receiptId,
    amountFen: bill.amountFen,
  };
  if (!receipt) return { state: "due", terms };
  return visit.meal.phase === "paid"
    ? { state: "paid", terms, visit }
    : {
        state: "recoverable",
        terms,
        visit: {
          ...visit,
          meal: advanceRestaurantMeal(visit.meal, {
            type: "payment-confirmed",
          }),
        },
      };
}

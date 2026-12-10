/** One restaurant visit. Payment uses the existing integer-fen inventory wallet. */
export const restaurantMealStorageKey = "lingotrip:restaurant-pilot:meal:v1";

export const restaurantMealMenu = {
  dumplings: {
    vi: "Một đĩa sủi cảo",
    orderZh: "请给我一盘饺子。",
    amountFen: 1800,
  },
  beefNoodles: {
    vi: "Một bát mì bò",
    orderZh: "请给我一碗牛肉面。",
    amountFen: 2400,
  },
} as const;

export type RestaurantDishId = keyof typeof restaurantMealMenu;
type EmptyPhase = "seated" | "menu";
type DishPhase = "ordered" | "served" | "eaten" | "bill" | "paid";
type Identity = { readonly version: 1; readonly id: string };
export type RestaurantMeal =
  | (Identity & { readonly phase: EmptyPhase })
  | (Identity & {
      readonly phase: DishPhase;
      readonly dishId: RestaurantDishId;
    });
export type RestaurantMealAction =
  | { type: "call-server" }
  | { type: "order"; dishId: RestaurantDishId }
  | { type: "serve" }
  | { type: "eat" }
  | { type: "request-bill" }
  | { type: "payment-confirmed" };
export type RestaurantMealBill = { id: string; amountFen: number };
export type RestaurantMealPaymentResult =
  | "paid"
  | "insufficient"
  | "unavailable";

const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const paymentPrefix = "restaurant-meal-";

export function isRestaurantMealPaymentId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.startsWith(paymentPrefix) &&
    uuid.test(value.slice(paymentPrefix.length))
  );
}

export function isRestaurantMealAmount(value: unknown): value is 1800 | 2400 {
  return Object.values(restaurantMealMenu).some(
    (dish) => dish.amountFen === value,
  );
}

function isDishId(value: unknown): value is RestaurantDishId {
  return typeof value === "string" && Object.hasOwn(restaurantMealMenu, value);
}

function identity(id: string): Identity {
  return { version: 1, id };
}

export function createRestaurantMeal(id: string): RestaurantMeal {
  if (!uuid.test(id)) throw new Error("Invalid restaurant meal identifier");
  return { ...identity(id), phase: "seated" };
}

/** Reject malformed or impossible saves; derive the price locally from the dish. */
export function readRestaurantMeal(raw: unknown): RestaurantMeal | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return;
  const row = raw as Record<string, unknown>;
  if (row.version !== 1 || typeof row.id !== "string" || !uuid.test(row.id))
    return;
  const base = identity(row.id);
  if (row.phase === "seated" || row.phase === "menu") {
    if (row.dishId !== undefined) return;
    return { ...base, phase: row.phase };
  }
  if (
    (row.phase === "ordered" ||
      row.phase === "served" ||
      row.phase === "eaten" ||
      row.phase === "bill" ||
      row.phase === "paid") &&
    isDishId(row.dishId)
  )
    return { ...base, phase: row.phase, dishId: row.dishId };
}

export function restaurantMealBill(
  state: RestaurantMeal,
): RestaurantMealBill | undefined {
  if (state.phase !== "bill" && state.phase !== "paid") return;
  return {
    id: paymentPrefix + state.id,
    amountFen: restaurantMealMenu[state.dishId].amountFen,
  };
}

/** Caller sends payment-confirmed only after the wallet ledger confirms the bill. */
export function advanceRestaurantMeal(
  state: RestaurantMeal,
  action: RestaurantMealAction,
): RestaurantMeal {
  switch (action.type) {
    case "call-server":
      return state.phase === "seated" ? { ...state, phase: "menu" } : state;
    case "order":
      return state.phase === "menu" && isDishId(action.dishId)
        ? { ...state, phase: "ordered", dishId: action.dishId }
        : state;
    case "serve":
      return state.phase === "ordered" ? { ...state, phase: "served" } : state;
    case "eat":
      return state.phase === "served" ? { ...state, phase: "eaten" } : state;
    case "request-bill":
      return state.phase === "eaten" ? { ...state, phase: "bill" } : state;
    case "payment-confirmed":
      return state.phase === "bill" ? { ...state, phase: "paid" } : state;
    default:
      return state;
  }
}

import {
  lifeFoodCatalog,
  quoteLifeFoodBasket,
} from "../../../packages/core/life-food-basket.ts";
import { lifeFoodStartingStock } from "../../../packages/core/life-food-purchase.ts";
import {
  canStand,
  distance,
  type Point,
  type World,
} from "../../../packages/core/world.ts";

export const marketFoodStations = Object.freeze({
  select: lifeFoodCatalog.banana.shelf,
  weigh: "market-scale",
  pack: "packing-station",
  quote: lifeFoodCatalog.banana.seller,
} as const);

type FoodStation = (typeof marketFoodStations)[keyof typeof marketFoodStations];

export type LifeMarketFoodCart =
  | Readonly<{ state: "empty" }>
  | Readonly<{ state: "selected"; quantity: number }>
  | Readonly<{
      state: "weighed" | "packed";
      quantity: number;
      weightGrams: number;
    }>;

export type LifeMarketFoodAction =
  | Readonly<{ type: "select"; quantity: number }>
  | Readonly<{ type: "weigh" | "pack" | "cancel" }>;

export type LifeMarketFoodStationView = Readonly<{
  mode: "life";
  destination: "china";
  active: boolean;
  layered: boolean;
  navigating: boolean;
  world: World;
  player: Point;
  /** The interaction target opened by the current scene; never infer from the cart. */
  target: string;
}>;

export const lifeMarketBananaGrams = 120;
const empty: LifeMarketFoodCart = Object.freeze({ state: "empty" });

export function emptyLifeMarketFoodCart(): LifeMarketFoodCart {
  return empty;
}

function validQuantity(quantity: unknown): quantity is number {
  return (
    typeof quantity === "number" &&
    Number.isSafeInteger(quantity) &&
    quantity >= 1 &&
    quantity <= lifeFoodStartingStock
  );
}

function finite(point: Point | undefined): point is Point {
  return !!point && Number.isFinite(point.x) && Number.isFinite(point.y);
}

/** Validate the real current target and the layered navigation approach.
 * This does not replace the separate live NPC/epoch guard of wallet checkout.
 */
export function atLifeMarketFoodStation(
  view: LifeMarketFoodStationView | undefined,
  station: FoodStation,
): boolean {
  if (
    !Object.values(marketFoodStations).includes(station) ||
    !view ||
    view.mode !== "life" ||
    view.destination !== "china" ||
    view.active !== true ||
    view.layered !== true ||
    view.navigating !== false ||
    view.target !== station ||
    view.world.id !== "market" ||
    !view.world.navigation ||
    !finite(view.player)
  )
    return false;
  const approach = view.world.navigation.approaches[station];
  const [entity, ...duplicates] = view.world.entities.filter(
    ({ id }) => id === station,
  );
  return (
    !!entity &&
    !duplicates.length &&
    entity.kind === (station === marketFoodStations.quote ? "npc" : "object") &&
    finite(entity) &&
    finite(approach) &&
    distance(approach, entity) <= 1.12 &&
    distance(view.player, approach) <= 0.42 &&
    distance(view.player, entity) <= 1.35 &&
    canStand(view.world, view.player) &&
    canStand(view.world, approach)
  );
}

/** Local preparation only: no delayed actions, inventory writes, or receipts. */
export function advanceLifeMarketFoodCart(
  cart: LifeMarketFoodCart,
  action: LifeMarketFoodAction,
  view?: LifeMarketFoodStationView,
): LifeMarketFoodCart {
  switch (action.type) {
    case "cancel":
      return empty;
    case "select":
      if (
        !validQuantity(action.quantity) ||
        !atLifeMarketFoodStation(view, marketFoodStations.select)
      )
        return cart;
      if (cart.state !== "empty" && cart.quantity === action.quantity)
        return cart;
      return Object.freeze({ state: "selected", quantity: action.quantity });
    case "weigh":
      if (
        cart.state !== "selected" ||
        !validQuantity(cart.quantity) ||
        !atLifeMarketFoodStation(view, marketFoodStations.weigh)
      )
        return cart;
      return Object.freeze({
        state: "weighed",
        quantity: cart.quantity,
        weightGrams: cart.quantity * lifeMarketBananaGrams,
      });
    case "pack":
      if (
        cart.state !== "weighed" ||
        !validQuantity(cart.quantity) ||
        cart.weightGrams !== cart.quantity * lifeMarketBananaGrams ||
        !atLifeMarketFoodStation(view, marketFoodStations.pack)
      )
        return cart;
      return Object.freeze({ ...cart, state: "packed" });
  }
}

/** Create a quote at Sun using the current wallet revision. It remains unpaid. */
export function quoteLifeMarketFoodCart(
  cart: LifeMarketFoodCart,
  walletRevision: number,
  view: LifeMarketFoodStationView | undefined,
) {
  if (
    cart.state !== "packed" ||
    !validQuantity(cart.quantity) ||
    cart.weightGrams !== cart.quantity * lifeMarketBananaGrams ||
    !atLifeMarketFoodStation(view, marketFoodStations.quote)
  )
    return;
  return quoteLifeFoodBasket(
    { mode: "life", destination: "china", world: "market" },
    walletRevision,
    [{ item: lifeFoodCatalog.banana.item, quantity: cart.quantity }],
  );
}

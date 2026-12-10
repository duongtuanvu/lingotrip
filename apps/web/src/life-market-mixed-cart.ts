import {
  lifeFoodCatalog,
  quoteLifeFoodBasket,
} from "../../../packages/core/life-food-basket.ts";
import { quoteLifeFoodBasketV2 } from "../../../packages/core/life-food-basket-v2.ts";
import { quoteLifeFoodBasketV3 } from "../../../packages/core/life-food-basket-v3.ts";
import {
  lifeFoodFreshOffers,
  quoteLifeFoodBasketV4,
} from "../../../packages/core/life-food-basket-v4.ts";
import { lifeFoodGarlic } from "../../../packages/core/life-food-garlic.ts";
import { lifeFoodMarketAdditions } from "../../../packages/core/life-food-market-additions.ts";
import { lifeFoodStartingStock } from "../../../packages/core/life-food-purchase.ts";
import {
  canStand,
  distance,
  type Point,
} from "../../../packages/core/world.ts";
import {
  atLifeMarketFoodStation,
  lifeMarketBananaGrams,
  marketFoodStations,
  type LifeMarketFoodStationView,
} from "./life-market-food-cart.ts";

export const lifeMarketMixedOffers = Object.freeze({
  banana: Object.freeze({
    ...lifeFoodCatalog.banana,
    gramsPerUnit: lifeMarketBananaGrams,
    maxQuantity: lifeFoodStartingStock,
  }),
  tomato: Object.freeze({
    ...lifeFoodMarketAdditions.tomato,
    maxQuantity: 12,
  }),
  rice: Object.freeze({
    ...lifeFoodMarketAdditions.rice,
    maxQuantity: 40,
  }),
  garlic: Object.freeze({ ...lifeFoodGarlic, maxQuantity: 16 }),
  egg: Object.freeze({
    ...lifeFoodFreshOffers.egg,
    noun: "trứng gà",
    maxQuantity: 12,
  }),
  "chicken-pack": Object.freeze({
    ...lifeFoodFreshOffers["chicken-pack"],
    noun: "thịt gà",
    maxQuantity: 6,
  }),
} as const);
export const marketMixedStations = Object.freeze({
  weigh: marketFoodStations.weigh,
  pack: marketFoodStations.pack,
  quote: marketFoodStations.quote,
} as const);

const items = [
  "banana",
  "tomato",
  "rice",
  "garlic",
  "egg",
  "chicken-pack",
] as const;
export type LifeMarketMixedItem = (typeof items)[number];
export type LifeMarketMixedLine = Readonly<{
  item: LifeMarketMixedItem;
  quantity: number;
}>;
export type LifeMarketMixedCart =
  | Readonly<{ state: "empty"; lines: readonly [] }>
  | Readonly<{ state: "selected"; lines: readonly LifeMarketMixedLine[] }>
  | Readonly<{
      state: "weighed" | "packed";
      lines: readonly LifeMarketMixedLine[];
      weightGrams: number;
    }>;
export type LifeMarketMixedAction =
  | Readonly<{ type: "edit"; item: LifeMarketMixedItem; quantity: number }>
  | Readonly<{ type: "weigh" | "pack" | "cancel" }>;

type MixedStation =
  | (typeof marketMixedStations)[keyof typeof marketMixedStations]
  | (typeof lifeMarketMixedOffers)[LifeMarketMixedItem]["shelf"];
const noLines: readonly [] = Object.freeze([]);
const empty: LifeMarketMixedCart = Object.freeze({
  state: "empty",
  lines: noLines,
});
const market = { mode: "life", destination: "china", world: "market" } as const;

export function emptyLifeMarketMixedCart(): LifeMarketMixedCart {
  return empty;
}

function isItem(value: unknown): value is LifeMarketMixedItem {
  return (
    typeof value === "string" && Object.hasOwn(lifeMarketMixedOffers, value)
  );
}

function finite(point: Point | undefined): point is Point {
  return !!point && Number.isFinite(point.x) && Number.isFinite(point.y);
}

/** Existing bananas, scale, pack and Sun reuse the v1 geometry checks.
 * Additional shelves must also be the actual target, nearby and walkable.
 */
export function atLifeMarketMixedStation(
  view: LifeMarketFoodStationView | undefined,
  station: MixedStation,
): boolean {
  if (
    station === marketFoodStations.select ||
    station === marketMixedStations.weigh ||
    station === marketMixedStations.pack ||
    station === marketMixedStations.quote
  )
    return atLifeMarketFoodStation(view, station);
  if (
    (station !== lifeMarketMixedOffers.tomato.shelf &&
      station !== lifeMarketMixedOffers.rice.shelf &&
      station !== lifeMarketMixedOffers.garlic.shelf &&
      station !== lifeMarketMixedOffers.egg.shelf &&
      station !== lifeMarketMixedOffers["chicken-pack"].shelf) ||
    !view ||
    view.mode !== market.mode ||
    view.destination !== market.destination ||
    view.active !== true ||
    view.layered !== true ||
    view.navigating !== false ||
    view.target !== station ||
    view.world.id !== market.world ||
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
    entity.kind === "object" &&
    finite(entity) &&
    finite(approach) &&
    distance(entity, approach) <= 1.12 &&
    distance(view.player, approach) <= 0.42 &&
    distance(view.player, entity) <= 1.35 &&
    canStand(view.world, approach) &&
    canStand(view.world, view.player)
  );
}

function validLines(lines: readonly LifeMarketMixedLine[]) {
  let last = -1;
  return (
    lines.length > 0 &&
    lines.length <= items.length &&
    lines.every(({ item, quantity }) => {
      if (!isItem(item)) return false;
      const index = items.indexOf(item);
      if (
        index <= last ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1 ||
        quantity > lifeMarketMixedOffers[item].maxQuantity
      )
        return false;
      last = index;
      return true;
    })
  );
}

function weight(lines: readonly LifeMarketMixedLine[]) {
  return lines.reduce(
    (grams, { item, quantity }) =>
      grams + quantity * lifeMarketMixedOffers[item].gramsPerUnit,
    0,
  );
}

/** This draft reducer never reads or writes a wallet, stocks, or save. */
export function advanceLifeMarketMixedCart(
  cart: LifeMarketMixedCart,
  action: LifeMarketMixedAction,
  view?: LifeMarketFoodStationView,
): LifeMarketMixedCart {
  switch (action.type) {
    case "cancel":
      return empty;
    case "edit": {
      if (
        !isItem(action.item) ||
        !Number.isSafeInteger(action.quantity) ||
        action.quantity < 0 ||
        Object.is(action.quantity, -0) ||
        !atLifeMarketMixedStation(
          view,
          lifeMarketMixedOffers[action.item].shelf,
        )
      )
        return cart;
      const quantity = Math.min(
        action.quantity,
        lifeMarketMixedOffers[action.item].maxQuantity,
      );
      const prior =
        cart.lines.find(({ item }) => item === action.item)?.quantity ?? 0;
      if (prior === quantity) return cart;
      const lines = items.flatMap((item) => {
        if (item === action.item)
          return quantity ? [Object.freeze({ item, quantity })] : [];
        const line = cart.lines.find((old) => old.item === item);
        return line ? [Object.freeze({ ...line })] : [];
      });
      return lines.length
        ? Object.freeze({ state: "selected", lines: Object.freeze(lines) })
        : empty;
    }
    case "weigh":
      if (
        cart.state !== "selected" ||
        !validLines(cart.lines) ||
        !atLifeMarketMixedStation(view, marketMixedStations.weigh)
      )
        return cart;
      return Object.freeze({
        state: "weighed",
        lines: cart.lines,
        weightGrams: weight(cart.lines),
      });
    case "pack":
      if (
        cart.state !== "weighed" ||
        !validLines(cart.lines) ||
        cart.weightGrams !== weight(cart.lines) ||
        !atLifeMarketMixedStation(view, marketMixedStations.pack)
      )
        return cart;
      return Object.freeze({ ...cart, state: "packed" });
  }
}

/** No new persisted format: the original banana codec remains in use
 * for banana-only carts; v4 takes priority for fresh items; v3 for garlic.
 */
export function quoteLifeMarketMixedCart(
  cart: LifeMarketMixedCart,
  walletRevision: number,
  view: LifeMarketFoodStationView | undefined,
) {
  if (
    cart.state !== "packed" ||
    !validLines(cart.lines) ||
    cart.weightGrams !== weight(cart.lines) ||
    !atLifeMarketMixedStation(view, marketMixedStations.quote)
  )
    return;
  if (cart.lines.some(({ item }) => item === "egg" || item === "chicken-pack"))
    return quoteLifeFoodBasketV4(market, walletRevision, cart.lines);
  if (cart.lines.some(({ item }) => item === "garlic"))
    return quoteLifeFoodBasketV3(market, walletRevision, cart.lines);
  return cart.lines.length === 1 && cart.lines[0]?.item === "banana"
    ? quoteLifeFoodBasket(market, walletRevision, cart.lines)
    : quoteLifeFoodBasketV2(market, walletRevision, cart.lines);
}

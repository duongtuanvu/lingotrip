import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import { confirmLifeFoodPurchase } from "../packages/core/life-food-purchase.ts";
import { confirmLifeFoodPurchaseV2 } from "../packages/core/life-food-purchase-v2.ts";
import { route } from "../packages/core/world.ts";
import { designMarketFloor } from "../apps/web/src/market-floor-plan.ts";
import type { LifeMarketFoodStationView } from "../apps/web/src/life-market-food-cart.ts";
import {
  advanceLifeMarketMixedCart,
  atLifeMarketMixedStation,
  emptyLifeMarketMixedCart,
  lifeMarketMixedOffers as offers,
  marketMixedStations as at,
  quoteLifeMarketMixedCart,
  type LifeMarketMixedCart,
  type LifeMarketMixedItem,
} from "../apps/web/src/life-market-mixed-cart.ts";

const world = designMarketFloor(worldById.get("market")!, "");
const market = { mode: "life", destination: "china", world: "market" };
const view = (target: string): LifeMarketFoodStationView => ({
  mode: "life",
  destination: "china",
  active: true,
  layered: true,
  navigating: false,
  world,
  player: world.navigation!.approaches[target]!,
  target,
});
const edit = (
  cart: LifeMarketMixedCart,
  item: LifeMarketMixedItem,
  quantity: number,
) =>
  advanceLifeMarketMixedCart(
    cart,
    { type: "edit", item, quantity },
    view(offers[item].shelf),
  );
const weigh = (cart: LifeMarketMixedCart) =>
  advanceLifeMarketMixedCart(cart, { type: "weigh" }, view(at.weigh));
const pack = (cart: LifeMarketMixedCart) =>
  advanceLifeMarketMixedCart(cart, { type: "pack" }, view(at.pack));
const draft = () =>
  edit(edit(emptyLifeMarketMixedCart(), "rice", 5), "tomato", 2);

test("the three existing shelves and the weigh/pack/checkout stations are walkably connected", () => {
  let point = world.spawn;
  for (const station of [
    offers.banana.shelf,
    offers.tomato.shelf,
    offers.rice.shelf,
    at.weigh,
    at.pack,
    at.quote,
  ]) {
    const current = view(station);
    point = route(world, point, current.player, 0.11).at(-1) ?? point;
    assert.ok(
      atLifeMarketMixedStation({ ...current, player: point }, station),
      station,
    );
  }
});

test("mixed basket preserves canonical line order and real preparation before 700-fen quote", () => {
  const selected = draft();
  assert.deepEqual(selected, {
    state: "selected",
    lines: [
      { item: "tomato", quantity: 2 },
      { item: "rice", quantity: 5 },
    ],
  });
  assert.ok(
    Object.isFrozen(selected.lines) && selected.lines.every(Object.isFrozen),
  );
  assert.equal(pack(selected), selected);
  assert.equal(
    quoteLifeMarketMixedCart(selected, 2, view(at.quote)),
    undefined,
  );
  const measured = weigh(selected);
  assert.deepEqual(measured, {
    ...selected,
    state: "weighed",
    weightGrams: 760,
  });
  assert.equal(
    quoteLifeMarketMixedCart(measured, 2, view(at.quote)),
    undefined,
  );
  const packed = pack(measured);
  const quote = quoteLifeMarketMixedCart(packed, 2, view(at.quote));
  assert.equal(quote?.version, 2);
  assert.equal(quote?.orderId, "j01-food-v2-r2-t2-g5");
  assert.equal(quote?.totalFen, 700);
  assert.equal(quote && "afterFen" in quote, false);
  assert.equal(
    quoteLifeMarketMixedCart(packed, 3, view(at.quote))?.expectedRevision,
    3,
  );
  assert.equal(quoteLifeMarketMixedCart(packed, 2, view(at.pack)), undefined);
});

test("zero removes, count updates reset, only banana returns v1; invalid edits are no-ops", () => {
  const initial = emptyLifeMarketMixedCart();
  const mixed = edit(draft(), "banana", 2);
  const ready = pack(weigh(mixed));
  assert.equal(edit(ready, "banana", 2), ready);
  const revised = edit(ready, "tomato", 0);
  assert.deepEqual(revised, {
    state: "selected",
    lines: [
      { item: "banana", quantity: 2 },
      { item: "rice", quantity: 5 },
    ],
  });
  assert.equal(quoteLifeMarketMixedCart(revised, 0, view(at.quote)), undefined);
  const onlyBanana = edit(revised, "rice", 0);
  assert.equal(
    quoteLifeMarketMixedCart(pack(weigh(onlyBanana)), 0, view(at.quote))
      ?.orderId,
    "j01-food-v1-r0-b2",
  );
  assert.equal(edit(onlyBanana, "banana", 0), initial);
  assert.equal(advanceLifeMarketMixedCart(ready, { type: "cancel" }), initial);
  for (const invalid of [-1, -0, 1.1, NaN, Infinity]) {
    assert.equal(edit(ready, "tomato", invalid), ready);
  }
});

test("quantity caps match actual finite initial supply, and cannot overflow or invent stock", () => {
  const funded: InventoryState = {
    version: 1,
    journey: "beijing",
    openingFen: 0,
    fen: 10_000,
    applied: ["life-wage-test"],
    wallet: [{ id: "life-wage-test", deltaFen: 10_000, afterFen: 10_000 }],
    lines: [],
  };
  for (const [item, expected] of [
    ["banana", 8],
    ["tomato", 12],
    ["rice", 40],
  ] as const) {
    const capped = edit(
      emptyLifeMarketMixedCart(),
      item,
      Number.MAX_SAFE_INTEGER,
    );
    assert.deepEqual(capped.lines, [{ item, quantity: expected }]);
    const quote = quoteLifeMarketMixedCart(
      pack(weigh(capped)),
      funded.applied.length,
      view(at.quote),
    );
    assert.ok(quote);
    const confirm =
      quote.version === 1 ? confirmLifeFoodPurchase : confirmLifeFoodPurchaseV2;
    const paid = confirm(market, funded, quote);
    assert.ok(paid.ok);
    assert.equal(
      paid.state.lines.some(
        ({ item: sku, owner }) => sku === item && owner === quote.merchant,
      ),
      false,
    );
  }
  assert.deepEqual(funded.lines, []);
});

test("missing or stale shelf presence, motion, duplicate entities and wrong stations do not mutate draft", () => {
  const selected = draft();
  const shelf = view(offers.rice.shelf);
  for (const invalid of [
    undefined,
    view(offers.tomato.shelf),
    { ...shelf, player: world.spawn },
    { ...shelf, navigating: true },
    { ...shelf, active: false },
    { ...shelf, layered: false },
    { ...shelf, world: { ...world, navigation: undefined } },
    {
      ...shelf,
      world: {
        ...world,
        entities: world.entities.filter(({ id }) => id !== offers.rice.shelf),
      },
    },
    {
      ...shelf,
      world: {
        ...world,
        entities: [
          ...world.entities,
          world.entities.find(({ id }) => id === offers.rice.shelf)!,
        ],
      },
    },
  ]) {
    assert.equal(
      advanceLifeMarketMixedCart(
        selected,
        { type: "edit", item: "rice", quantity: 6 },
        invalid,
      ),
      selected,
    );
  }
  assert.equal(
    advanceLifeMarketMixedCart(selected, { type: "weigh" }, shelf),
    selected,
  );
  assert.equal(
    quoteLifeMarketMixedCart(
      { state: "packed", lines: selected.lines, weightGrams: 1 },
      0,
      view(at.quote),
    ),
    undefined,
  );
});

test("garlic physically enters mixed v3 by the bulb and can be removed without changing v2 rules", () => {
  const rice = edit(emptyLifeMarketMixedCart(), "rice", 5);
  const chosen = edit(rice, "garlic", 2);
  assert.equal(atLifeMarketMixedStation(view("aromatics"), "aromatics"), true);
  const weighed = weigh(chosen);
  assert.equal(weighed.state, "weighed");
  if (weighed.state !== "weighed") return;
  assert.equal(weighed.weightGrams, 590);
  const packed = pack(weighed);
  const withGarlic = quoteLifeMarketMixedCart(packed, 7, view(at.quote));
  assert.equal(withGarlic?.orderId, "j01-food-v3-r7-g5-a2");
  assert.equal(withGarlic?.totalFen, 640);
  const withoutGarlic = edit(packed, "garlic", 0);
  assert.equal(withoutGarlic.state, "selected");
  assert.equal(
    quoteLifeMarketMixedCart(pack(weigh(withoutGarlic)), 7, view(at.quote))
      ?.orderId,
    "j01-food-v2-r7-g5",
  );
});

test("fresh counts require the real fixtures; a quantity edit invalidates a packed v4 quote", () => {
  const fresh = designMarketFloor(
    worldById.get("market")!,
    "?life=walk&destination=china&life-market-food=mixed-preview",
  );
  const freshView = (target: string) => ({
    ...view(target),
    world: fresh,
    player: fresh.navigation!.approaches[target]!,
  });
  const empty = emptyLifeMarketMixedCart();
  const egg = { type: "edit", item: "egg", quantity: 2 } as const;
  const chicken = { type: "edit", item: "chicken-pack", quantity: 1 } as const;
  const eggView = freshView(offers.egg.shelf);
  const meatView = freshView(offers["chicken-pack"].shelf);
  assert.equal(
    advanceLifeMarketMixedCart(empty, egg, view(offers.egg.shelf)),
    empty,
  );
  assert.equal(advanceLifeMarketMixedCart(empty, egg, meatView), empty);
  const selected = advanceLifeMarketMixedCart(
    advanceLifeMarketMixedCart(empty, egg, eggView),
    chicken,
    meatView,
  );
  const measured = weigh(selected);
  assert.deepEqual(measured, {
    ...selected,
    state: "weighed",
    weightGrams: 410,
  });
  const packed = pack(measured);
  const checkout = quoteLifeMarketMixedCart(packed, 2, view(at.quote));
  assert.equal(checkout?.version, 4);
  assert.equal(checkout?.orderId, "j01-food-v4-r2-e2-c1");
  assert.equal(checkout?.totalFen, 1400);
  const updated = advanceLifeMarketMixedCart(
    packed,
    { ...egg, quantity: 3 },
    eggView,
  );
  assert.equal(updated.state, "selected");
  assert.equal(quoteLifeMarketMixedCart(updated, 2, view(at.quote)), undefined);
});

import { resolveLifeFeatures } from "../apps/web/src/life-features.ts";
import { tomatoEggSupper } from "../packages/core/life-home-recipe.ts";
import {
  openLifeWalk,
  persistLifeWalk,
} from "../apps/web/src/life-walk-save.ts";

test("a standard Beijing logistics player can put all dinner ingredients in one cart", () => {
  for (const search of [
    "",
    "?mode=life&life=walk&destination=china",
    "?utm_source=facebook",
  ]) {
    const features = resolveLifeFeatures("china", "logistics", true, search);
    assert(
      features.homeMealPreview &&
        features.marketFoodPreview &&
        features.mixedFoodPreview,
    );
    const scene = designMarketFloor(
      worldById.get("market")!,
      search,
      features.mixedFoodPreview,
    );
    let cart = emptyLifeMarketMixedCart();
    for (const { item, quantity } of tomatoEggSupper.ingredients) {
      const target = offers[item].shelf;
      const player = scene.navigation!.approaches[target];
      assert.ok(player, target);
      cart = advanceLifeMarketMixedCart(
        cart,
        { type: "edit", item, quantity },
        { ...view(target), player, world: scene },
      );
      assert.equal(
        cart.lines.find((line) => line.item === item)?.quantity,
        quantity,
      );
    }
    assert.equal(cart.lines.length, 2);
  }
});
test("fresh food collision geometry cannot leak between roles, overrides or cached saves", () => {
  for (const [destination, role, standard, search, expected] of [
    ["china", "office", true, "", false],
    ["china", "logistics", false, "", false],
    ["china", "logistics", true, "?life-market-food=off", false],
    ["china", "logistics", true, "?life-story=off", false],
    ["china", "office", false, "?life-market-food=mixed-preview", true],
    ["uk", "logistics", true, "", false],
  ] as const)
    assert.equal(
      resolveLifeFeatures(destination, role, standard, search).mixedFoodPreview,
      expected,
    );
  const point = { x: 10.15, y: 2.75 };
  const rows = new Map<string, string>();
  const storage = {
    getItem: (k: string) => rows.get(k) ?? null,
    setItem: (k: string, v: string) => void rows.set(k, v),
  };
  for (const fresh of [false, true, false, true]) {
    assert(
      persistLifeWalk(
        { world: "market", position: point },
        "china",
        "",
        storage,
        false,
        fresh,
      ),
    );
    const restored = openLifeWalk("china", "", storage, false, fresh).saved!;
    assert.equal(
      restored.position.x === point.x && restored.position.y === point.y,
      !fresh,
    );
  }
});

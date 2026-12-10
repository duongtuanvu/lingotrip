import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import { designMarketFloor } from "../apps/web/src/market-floor-plan.ts";
import {
  advanceLifeMarketFoodCart,
  atLifeMarketFoodStation,
  emptyLifeMarketFoodCart,
  lifeMarketBananaGrams,
  marketFoodStations as at,
  quoteLifeMarketFoodCart,
  type LifeMarketFoodStationView,
} from "../apps/web/src/life-market-food-cart.ts";
import { route } from "../packages/core/world.ts";

const market = designMarketFloor(worldById.get("market")!, "");
const view = (target: string): LifeMarketFoodStationView => ({
  mode: "life",
  destination: "china",
  active: true,
  layered: true,
  navigating: false,
  world: market,
  player: market.navigation!.approaches[target]!,
  target,
});
const select = (quantity: number) =>
  advanceLifeMarketFoodCart(
    emptyLifeMarketFoodCart(),
    { type: "select", quantity },
    view(at.select),
  );
const weigh = (cart: ReturnType<typeof select>) =>
  advanceLifeMarketFoodCart(cart, { type: "weigh" }, view(at.weigh));
const pack = (cart: ReturnType<typeof select>) =>
  advanceLifeMarketFoodCart(cart, { type: "pack" }, view(at.pack));

test("all four existing stations are reachable by layered market navigation", () => {
  let point = market.spawn;
  for (const station of Object.values(at)) {
    const current = view(station);
    const routeTo = route(market, point, current.player, 0.11);
    const end = routeTo.at(-1) ?? point;
    assert.ok(
      atLifeMarketFoodStation({ ...current, player: end }, station),
      station,
    );
    point = end;
  }
});

test("two bananas require real select, weigh, pack then Sun's unpaid 400-fen quote", () => {
  const selected = select(2);
  assert.deepEqual(selected, { state: "selected", quantity: 2 });
  assert.equal(pack(selected), selected);
  assert.equal(quoteLifeMarketFoodCart(selected, 3, view(at.quote)), undefined);
  const weighed = weigh(selected);
  assert.deepEqual(weighed, {
    state: "weighed",
    quantity: 2,
    weightGrams: 240,
  });
  assert.equal(weigh(weighed), weighed);
  assert.equal(quoteLifeMarketFoodCart(weighed, 3, view(at.quote)), undefined);
  const packed = pack(weighed);
  assert.deepEqual(packed, { state: "packed", quantity: 2, weightGrams: 240 });
  const first = quoteLifeMarketFoodCart(packed, 3, view(at.quote));
  assert.equal(first?.orderId, "j01-food-v1-r3-b2");
  assert.deepEqual(first?.lines, [
    { item: "banana", quantity: 2, unit: "quả", unitFen: 200, lineFen: 400 },
  ]);
  assert.equal(first?.totalFen, 400);
  assert.equal(first && "afterFen" in first, false);
  assert.equal(
    quoteLifeMarketFoodCart(packed, 4, view(at.quote))?.expectedRevision,
    4,
  );
  assert.equal(quoteLifeMarketFoodCart(packed, NaN, view(at.quote)), undefined);
  assert.ok(Object.isFrozen(packed));
});

test("selecting a new valid quantity invalidates prior weight and pack; cancel drops the draft", () => {
  const prepared = pack(weigh(select(2)));
  const revised = advanceLifeMarketFoodCart(
    prepared,
    { type: "select", quantity: 8 },
    view(at.select),
  );
  assert.deepEqual(revised, { state: "selected", quantity: 8 });
  assert.equal(quoteLifeMarketFoodCart(revised, 0, view(at.quote)), undefined);
  assert.deepEqual(pack(weigh(revised)), {
    state: "packed",
    quantity: 8,
    weightGrams: 8 * lifeMarketBananaGrams,
  });
  assert.deepEqual(advanceLifeMarketFoodCart(prepared, { type: "cancel" }), {
    state: "empty",
  });
  for (const quantity of [0, -1, 9, Infinity, NaN, 1.5]) {
    assert.equal(
      advanceLifeMarketFoodCart(
        prepared,
        { type: "select", quantity },
        view(at.select),
      ),
      prepared,
    );
  }
  assert.equal(
    quoteLifeMarketFoodCart(
      { state: "packed", quantity: 1, weightGrams: 121 },
      0,
      view(at.quote),
    ),
    undefined,
  );
});

test("a stale target, movement, hidden scene or fake station cannot advance the cart", () => {
  const current = select(1);
  const scale = view(at.weigh);
  for (const stale of [
    undefined,
    view(at.select),
    { ...scale, target: at.pack },
    { ...scale, player: market.spawn },
    { ...scale, player: { x: Infinity, y: 13.7 } },
    { ...scale, active: false },
    { ...scale, layered: false },
    { ...scale, navigating: true },
    { ...scale, world: { ...market, id: "elsewhere" } },
    { ...scale, world: { ...market, navigation: undefined } },
    {
      ...scale,
      world: {
        ...market,
        entities: market.entities.filter(({ id }) => id !== at.weigh),
      },
    },
    {
      ...scale,
      world: {
        ...market,
        entities: [
          ...market.entities,
          market.entities.find(({ id }) => id === at.weigh)!,
        ],
      },
    },
  ]) {
    assert.equal(
      advanceLifeMarketFoodCart(current, { type: "weigh" }, stale),
      current,
    );
  }
  assert.equal(
    quoteLifeMarketFoodCart(pack(weigh(current)), 1, scale),
    undefined,
  );
});

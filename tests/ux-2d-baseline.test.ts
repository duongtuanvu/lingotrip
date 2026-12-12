import { deepEqual, equal, ok } from "node:assert/strict";
import { test } from "node:test";
import { usesLayeredMarket } from "../apps/web/src/layered-market.ts";
import {
  designMarketFloor,
  usesMarketFloor,
} from "../apps/web/src/market-floor-plan.ts";
import {
  restaurantArrival,
  restaurantExterior,
  restaurantInterior,
  usesLayeredRestaurant,
} from "../apps/web/src/restaurant-interior.ts";
import { worldById } from "../packages/core/content.ts";
import { canStand, route } from "../packages/core/world.ts";

test("2.5D baseline: the default restaurant and market are scoped to their own maps", () => {
  const market = "?layered=market&marketLayout=polish&marketLight=aisle";
  const dining = "?interior=restaurant";
  for (const id of worldById.keys()) {
    equal(usesLayeredMarket(id, ""), id === "market");
    equal(usesMarketFloor(id, ""), id === "market");
    equal(
      usesMarketFloor(id, "?market=legacy&layered=market&marketLayout=polish"),
      false,
    );
    equal(usesLayeredRestaurant(id, ""), id === "restaurant");
    equal(usesLayeredRestaurant(id, "?restaurant=legacy"), false);
    equal(usesLayeredMarket(id, market), id === "market");
    equal(usesMarketFloor(id, market), id === "market");
    equal(usesLayeredRestaurant(id, dining), id === "restaurant");
    equal(usesLayeredRestaurant(id, market), id === "restaurant");
  }
  equal(usesMarketFloor("market", "?marketLayout=polish"), false);
  equal(usesMarketFloor("market", "?layered=market"), false);
});

test("2.5D baseline: market and restaurant preserve authored IDs and landing access", () => {
  const market = worldById.get("market")!;
  const hutong = worldById.get("hutong")!;
  const dining = worldById.get("restaurant")!;
  const preview = "?interior=restaurant";
  const originals = structuredClone({ market, hutong, dining });
  const marketRoom = designMarketFloor(market, "?visual-style=classic"),
    diningRoom = restaurantInterior(dining);
  const ids = (w: typeof market) => w.entities.map((e) => e.id);
  ok(ids(market).every((id) => ids(marketRoom).includes(id)));
  deepEqual(ids(diningRoom).slice(0, dining.entities.length), ids(dining));
  ok(diningRoom.entities.slice(dining.entities.length).every((e) => !e.label));
  deepEqual(ids(restaurantExterior(hutong, preview)), ids(hutong));
  const there = restaurantArrival("hutong", "dine", "restaurant", preview)!;
  const back = restaurantArrival(
    "restaurant",
    "leave-food",
    "hutong",
    preview,
  )!;
  ok(there && canStand(diningRoom, there));
  ok(back && canStand(restaurantExterior(hutong, preview), back));
  const exit = diningRoom.entities.find((e) => e.id === "leave-food")!;
  ok(route(diningRoom, there, exit, 1.15).length > 0);
  equal(
    restaurantArrival("hutong", "dine", "restaurant", "?restaurant=legacy"),
    undefined,
  );
  deepEqual({ market, hutong, dining }, originals);
});

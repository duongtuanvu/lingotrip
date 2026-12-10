import { strict as assert } from "node:assert";
import { test } from "node:test";
import { worldById } from "../packages/core/content.ts";
import {
  restaurantFurniture,
  restaurantPremiumFurniture,
} from "../apps/web/src/restaurant-furniture.ts";
import {
  restaurantInterior,
  usesRestaurantPremiumPilot,
} from "../apps/web/src/restaurant-interior.ts";

test("Style B is opt-in and only available on the layered Beijing restaurant", () => {
  const flag = "?visual-pilot=restaurant-b";
  assert.equal(usesRestaurantPremiumPilot("restaurant", flag), true);
  assert.equal(usesRestaurantPremiumPilot("restaurant", ""), false);
  assert.equal(
    usesRestaurantPremiumPilot("restaurant", "?visual-pilot=restaurant"),
    false,
  );
  assert.equal(usesRestaurantPremiumPilot("hutong", flag), false);
  assert.equal(
    usesRestaurantPremiumPilot("restaurant", flag + "&restaurant=legacy"),
    false,
  );
});

test("Style B retains the existing footprint for every restaurant prop", () => {
  const dining = restaurantInterior(worldById.get("restaurant")!);
  let rendered = 0;
  for (const { id } of dining.entities) {
    const current = restaurantFurniture.size(id);
    if (current) rendered += 1;
    assert.deepEqual(restaurantPremiumFurniture.size(id), current, id);
  }
  assert.ok(rendered > 10);
});

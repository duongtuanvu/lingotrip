import { existsSync } from "node:fs";
import { identityArt } from "../apps/web/src/restaurant-identity-art.ts";
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { worldById } from "../packages/core/content.ts";
import {
  restaurantFurniture,
  restaurantPremiumFurniture,
} from "../apps/web/src/restaurant-furniture.ts";
import {
  restaurantInterior,
  restaurantDaylightFraming,
  restaurantFixtureHeight,
  usesRestaurantPremiumPilot,
} from "../apps/web/src/restaurant-interior.ts";

test("Style B is on by default and only available on the layered Beijing restaurant", () => {
  const flag = "?visual-pilot=restaurant-b";
  assert.equal(usesRestaurantPremiumPilot("restaurant", flag), true);
  assert.equal(usesRestaurantPremiumPilot("restaurant", ""), true);
  assert.equal(
    usesRestaurantPremiumPilot("restaurant", "?visual-style=classic"),
    false,
  );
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

test("Cartoon only affects this restaurant and respects both fallbacks", () => {
  const cartoon = "?visual-style=cartoon";
  assert.equal(usesRestaurantPremiumPilot("restaurant", cartoon), true);
  assert.equal(usesRestaurantPremiumPilot("hotel", cartoon), false);
  assert.equal(usesRestaurantPremiumPilot("market", cartoon), false);
  assert.equal(
    usesRestaurantPremiumPilot("restaurant", cartoon + "&restaurant=legacy"),
    false,
  );
  assert.equal(
    usesRestaurantPremiumPilot(
      "restaurant",
      cartoon + "&visual-pilot=restaurant-original",
    ),
    false,
  );
  assert.equal(
    usesRestaurantPremiumPilot("restaurant", "?visual-style=original"),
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

test("daylight room framing keeps the phone view wide while bringing desktop closer", () => {
  const mobile = restaurantDaylightFraming({ width: 375, height: 620 });
  const tiny = restaurantDaylightFraming({ width: 320, height: 560 });
  const desktop = restaurantDaylightFraming({ width: 1190, height: 660 });
  assert.ok(mobile.zoom > 0.82 && mobile.zoom < 0.88);
  assert.equal(tiny.zoom, 0.78);
  assert.ok(desktop.zoom > 1.58 && desktop.zoom <= 1.64);
  assert.ok(mobile.leadY < 35 && desktop.leadY > 35);
});

test("Each non-furniture service or learning fixture has its own cartoon render and measured anchor", () => {
  const world = restaurantInterior(worldById.get("restaurant")!);
  const modeled = world.entities
    .filter(
      (e) =>
        restaurantFurniture.size(e.id) &&
        !/^table[12]$|^restaurant-seat-/.test(e.id),
    )
    .map((e) => e.id)
    .sort();
  assert.deepEqual(Object.keys(identityArt).sort(), modeled);
  assert.equal(
    new Set(Object.values(identityArt).map((asset) => asset.name)).size,
    modeled.length,
  );
  for (const [id, art] of Object.entries(identityArt)) {
    assert.ok(art.originY > art.frame / 2 && art.originY < art.frame);
    assert.ok(art.size > 0);
    assert.ok(
      existsSync(
        new URL(
          `../apps/web/public/art/restaurant-pilot/${art.name}.webp`,
          import.meta.url,
        ),
      ),
    );
    assert.equal(
      Boolean(art.surfaceLift),
      Boolean(restaurantFixtureHeight(id)),
      id,
    );
  }
});

import { strict as assert } from "node:assert";
import { test } from "node:test";
import { restaurantInterior } from "../apps/web/src/restaurant-interior.ts";
import {
  pilotSeatApproach,
  pilotSeatIds,
} from "../apps/web/src/restaurant-seat.ts";
import { worldById } from "../packages/core/content.ts";
import { canStand, distance, route } from "../packages/core/world.ts";
import { fresh } from "../packages/core/profile.ts";
import { openAdventureInventory } from "../apps/web/src/experience-inventory.ts";

test("each chair has a reachable standing point; the original chairs are not interactive", () => {
  const raw = worldById.get("restaurant")!;
  const w = restaurantInterior(raw, true);
  for (const id of pilotSeatIds) {
    assert.ok(w.entities.find((e) => e.id === id)?.label);
    assert.equal(
      restaurantInterior(raw).entities.find((e) => e.id === id)?.label,
      undefined,
    );
    const at = pilotSeatApproach(w, id);
    assert.ok(at && canStand(w, at));
    const steps = route(w, { x: 5.25, y: 8.75 }, at, 0.11);
    assert.ok(steps.length);
    assert.ok(distance(steps.at(-1)!, at) < 0.18);
  }
});

test("payment is exactly once after reload, rejects the wrong amount, and uses the real inventory ledger", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => void values.set(k, v),
  } satisfies Pick<Storage, "getItem" | "setItem">;
  const active = fresh("restaurant");
  let balance = 0;
  const open = () =>
    openAdventureInventory(active, "beijing", storage, (stock) => {
      balance = stock.fen;
    })!;
  const bill = {
    id: "restaurant-meal-dffd7549-de33-4b75-90f8-c081193dcc25",
    amountFen: 1800,
  };
  let shop = open();
  assert.equal(balance, 30000);
  assert.equal(
    shop.payRestaurantMeal({ ...bill, amountFen: 100 }),
    "unavailable",
  );
  assert.equal(shop.payRestaurantMeal(bill), "paid");
  assert.equal(balance, 28200);
  shop = open();
  assert.equal(shop.restaurantReceipt(bill.id, 1800), true);
  assert.equal(shop.payRestaurantMeal(bill), "paid");
  assert.equal(
    shop.payRestaurantMeal({ ...bill, amountFen: 2400 }),
    "unavailable",
  );
  assert.equal(balance, 28200);
});

test("a storage failure leaves the wallet unchanged", () => {
  const values = new Map<string, string>();
  let fail = false;
  const storage = {
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (fail) throw Error("quota");
      values.set(k, v);
    },
  };
  let balance = 0;
  const shop = openAdventureInventory(
    fresh("restaurant"),
    "beijing",
    storage,
    (stock) => {
      balance = stock.fen;
    },
  )!;
  fail = true;
  const bill = {
    id: "restaurant-meal-dffd7549-de33-4b75-90f8-c081193dcc25",
    amountFen: 1800,
  };
  assert.equal(shop.payRestaurantMeal(bill), "unavailable");
  assert.equal(balance, 30000);
  assert.equal(shop.restaurantReceipt(bill.id, 1800), false);
});

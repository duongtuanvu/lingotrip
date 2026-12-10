import assert from "node:assert/strict";
import { test } from "node:test";
import { openAdventureInventory } from "../apps/web/src/experience-inventory.ts";
import { marketAppleStock } from "../apps/web/src/market-shop.ts";
import { canPlayMarketOrder } from "../apps/web/src/market-order.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import { fresh } from "../packages/core/profile.ts";

const key = "lingotrip:rpg:inventory:beijing:v1";
function session() {
  let fail = false;
  let world = "market";
  const values = new Map<string, string>();
  const events: Array<[string, number]> = [];
  let stock: InventoryState;
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (fail) throw Error("quota");
      values.set(key, value);
    },
  };
  const open = () =>
    openAdventureInventory(
      fresh("market"),
      "beijing",
      storage,
      (state) => {
        stock = state;
      },
      undefined,
      (id, count) => events.push([id, count]),
      undefined,
      () => world,
    )!;
  return {
    open,
    values,
    events,
    stock: () => stock,
    fail: () => {
      fail = true;
    },
    move: (next: string) => {
      world = next;
    },
  };
}

test("new market checkout is on by default only in layered Cartoon Market", () => {
  assert.equal(canPlayMarketOrder("market", ""), true);
  assert.equal(canPlayMarketOrder("market", "?map-actions=off"), false);
  assert.equal(
    canPlayMarketOrder("hotel", "?visual-style=cartoon&map-actions=preview"),
    false,
  );
  assert.equal(
    canPlayMarketOrder("market", "?visual-style=cartoon&map-actions=preview"),
    true,
  );
});

test("legacy market keeps its original transaction flow", () => {
  assert.equal(canPlayMarketOrder("market", "?marketLayout=legacy"), false);
  assert.equal(canPlayMarketOrder("market", "?visual-style=classic"), false);
});

test("wrong weight, skipped steps and entering another map cannot settle an order", () => {
  const db = session();
  const shop = db.open();
  assert.equal(shop.startAppleOrder(2), true);
  for (const bad of [0, 1.5, 6, 2])
    assert.equal(shop.startAppleOrder(bad), false);
  assert.equal(shop.packAppleOrder(), false);
  assert.equal(shop.payAppleOrder(), false);
  assert.equal(shop.weighAppleOrder(400), false);
  assert.deepEqual(shop.appleOrder(), { phase: "weigh", quantity: 2 });
  db.move("hutong");
  assert.equal(shop.weighAppleOrder(420), false);
  assert.equal(shop.cancelAppleOrder(), false);
  assert.equal(marketAppleStock(db.stock()), 8);
  assert.equal(db.stock().fen, 30000);
});

test("resume, commit wallet/stock/items together and never pay the same order twice", () => {
  const db = session();
  let shop = db.open();
  assert.equal(shop.startAppleOrder(2), true);
  shop = db.open();
  assert.equal(shop.weighAppleOrder(420), true);
  assert.equal(shop.packAppleOrder(), true);
  const stale = db.open();
  assert.equal(shop.payAppleOrder(), true);
  assert.equal(stale.payAppleOrder(), false);
  shop = db.open();
  assert.equal(shop.appleOrder()?.phase, "paid");
  assert.equal(shop.payAppleOrder(), false);
  assert.equal(shop.cancelAppleOrder(), false);
  assert.equal(db.stock().fen, 29600);
  assert.equal(marketAppleStock(db.stock()), 6);
  assert.deepEqual(
    db
      .stock()
      .lines.find((line) => line.item === "apple" && line.owner === "player"),
    { kind: "stack", item: "apple", owner: "player", count: 2 },
  );
  assert.deepEqual(db.events, [["market-apple-buy-0", 2]]);
});

test("cancel, malformed preview save and failed storage write cannot change the wallet", () => {
  const db = session();
  const shop = db.open();
  assert.equal(shop.startAppleOrder(1), true);
  assert.equal(shop.cancelAppleOrder(), true);
  assert.equal(db.open().appleOrder(), undefined);
  const raw = JSON.parse(db.values.get(key)!);
  raw.appleOrder = {
    phase: "paid",
    quantity: 2,
    receipt: "market-apple-buy-0",
  };
  db.values.set(key, JSON.stringify(raw));
  const next = db.open();
  assert.equal(next.appleOrder(), undefined);
  assert.equal(next.startAppleOrder(1), true);
  assert.equal(next.weighAppleOrder(210), true);
  assert.equal(next.packAppleOrder(), true);
  db.fail();
  assert.equal(next.payAppleOrder(), false);
  assert.equal(next.appleOrder()?.phase, "pay");
  assert.equal(db.stock().fen, 30000);
  assert.equal(marketAppleStock(db.stock()), 8);
  assert.deepEqual(db.events, []);
});

import { strict as assert } from "node:assert";
import { test } from "node:test";
import { openAdventureInventory } from "../apps/web/src/experience-inventory.ts";
import { fresh as freshProfile } from "../packages/core/profile.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import {
  advanceRestaurantMeal as advance,
  createRestaurantMeal,
  isRestaurantMealPaymentId,
  readRestaurantMeal,
  restaurantMealBill,
  restaurantMealMenu,
  type RestaurantDishId,
  type RestaurantMealAction,
} from "../apps/web/src/restaurant-meal.ts";

const id = "9c6cf97e-f3d6-4685-98da-5020ac7a835d";
const fresh = () => createRestaurantMeal(id);
const toBill = (dishId: RestaurantDishId) =>
  (
    [
      { type: "call-server" },
      { type: "order", dishId },
      { type: "serve" },
      { type: "eat" },
      { type: "request-bill" },
    ] as const satisfies readonly RestaurantMealAction[]
  ).reduce(advance, fresh());

test("meal advances only in order and keeps one stable payable bill", () => {
  const bill = toBill("beefNoodles");
  assert.equal(bill.phase, "bill");
  const receipt = { id: "restaurant-meal-" + id, amountFen: 2400 };
  assert.deepEqual(restaurantMealBill(bill), receipt);
  const restored = readRestaurantMeal(JSON.parse(JSON.stringify(bill)));
  assert.deepEqual(restored, bill);
  assert.deepEqual(restaurantMealBill(restored!), receipt);
  assert.ok(isRestaurantMealPaymentId(receipt.id));
  const paid = advance(bill, { type: "payment-confirmed" });
  assert.equal(paid.phase, "paid");
  assert.deepEqual(restaurantMealBill(paid), receipt);
  assert.equal(advance(paid, { type: "payment-confirmed" }), paid);
  assert.equal(advance(paid, { type: "call-server" }), paid);
});

test("out-of-order actions, duplicate orders and price switching cannot mutate the meal", () => {
  const seated = fresh();
  assert.equal(advance(seated, { type: "payment-confirmed" }), seated);
  assert.equal(advance(seated, { type: "request-bill" }), seated);
  const menu = advance(seated, { type: "call-server" });
  assert.equal(advance(menu, { type: "serve" }), menu);
  const order = advance(menu, { type: "order", dishId: "dumplings" });
  assert.equal(advance(order, { type: "order", dishId: "beefNoodles" }), order);
  assert.equal(advance(order, { type: "eat" }), order);
  assert.equal(restaurantMealBill(order), undefined);
  assert.equal(
    restaurantMealBill(toBill("dumplings"))?.amountFen,
    restaurantMealMenu.dumplings.amountFen,
  );
});

test("restore rejects malformed state and prices are derived from the catalog only", () => {
  const bill = toBill("dumplings");
  assert.equal(readRestaurantMeal(null), undefined);
  assert.equal(readRestaurantMeal({ ...bill, version: 10 }), undefined);
  assert.equal(readRestaurantMeal({ ...bill, id: "unsafe" }), undefined);
  assert.equal(readRestaurantMeal({ ...bill, phase: "menu" }), undefined);
  assert.equal(
    readRestaurantMeal({ ...bill, dishId: "constructor" }),
    undefined,
  );
  assert.equal(readRestaurantMeal({ ...bill, dishId: undefined }), undefined);
  const restored = readRestaurantMeal({ ...bill, amountFen: 0 });
  assert.deepEqual(restored, bill);
  assert.equal(restaurantMealBill(restored!)?.amountFen, 1800);
  assert.ok(!isRestaurantMealPaymentId(id));
  assert.ok(!isRestaurantMealPaymentId("restaurant-meal-unsafe"));
  assert.throws(() => createRestaurantMeal("unsafe"));
});

function walletFixture(openingCny: number) {
  const profile = freshProfile("restaurant");
  profile.journey!.wallet = openingCny;
  const memory = new Map<string, string>();
  let canWrite = true;
  let latest: InventoryState | undefined;
  let world = "restaurant";
  const storage = {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (!canWrite) throw new Error("Simulated blocked browser storage");
      memory.set(key, value);
    },
  };
  return {
    open: () =>
      openAdventureInventory(
        profile,
        "beijing",
        storage,
        (stock) => {
          latest = stock;
        },
        undefined,
        undefined,
        undefined,
        () => world,
      )!,
    current: () => latest!,
    visit: (destination: string) => {
      world = destination;
    },
    blockWrites: () => {
      canWrite = false;
    },
  };
}

test("the inventory ledger restores a receipt with no second debit", () => {
  const fixture = walletFixture(25);
  const firstTab = fixture.open();
  const receipt = restaurantMealBill(toBill("beefNoodles"))!;
  assert.equal(firstTab.payRestaurantMeal(receipt), "paid");
  assert.equal(fixture.current().fen, 100);
  const reopened = fixture.open();
  assert.equal(reopened.restaurantReceipt(receipt.id, receipt.amountFen), true);
  assert.equal(reopened.payRestaurantMeal(receipt), "paid");
  assert.equal(
    reopened.payRestaurantMeal({ ...receipt, amountFen: 1800 }),
    "unavailable",
  );
  assert.equal(fixture.current().fen, 100);
  assert.equal(fixture.current().wallet.length, 1);
});

test("failed payment never changes the wallet or marks a receipt", () => {
  const receipt = restaurantMealBill(toBill("dumplings"))!;
  const low = walletFixture(17);
  const lowWallet = low.open();
  assert.equal(lowWallet.payRestaurantMeal(receipt), "insufficient");
  assert.equal(low.current().fen, 1700);
  assert.equal(
    lowWallet.restaurantReceipt(receipt.id, receipt.amountFen),
    false,
  );
  const blocked = walletFixture(25);
  const wallet = blocked.open();
  blocked.visit("hutong");
  assert.equal(wallet.payRestaurantMeal(receipt), "unavailable");
  blocked.visit("restaurant");
  blocked.blockWrites();
  assert.equal(wallet.payRestaurantMeal(receipt), "unavailable");
  assert.equal(blocked.current().fen, 2500);
  assert.equal(blocked.current().wallet.length, 0);
});

test("a stale tab cannot overwrite a newer wallet and can recover the paid bill on reload", () => {
  const fixture = walletFixture(25);
  const openFirst = fixture.open();
  const openSecond = fixture.open();
  const bill = restaurantMealBill(toBill("dumplings"))!;
  assert.equal(openSecond.payRestaurantMeal(bill), "paid");
  assert.equal(openFirst.payRestaurantMeal(bill), "unavailable");
  assert.equal(fixture.current().fen, 700);
  assert.equal(fixture.open().payRestaurantMeal(bill), "paid");
  assert.equal(fixture.current().fen, 700);
  assert.equal(fixture.current().wallet.length, 1);
});

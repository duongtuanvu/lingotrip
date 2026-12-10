import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceLifeRestaurantVisit,
  createLifeRestaurantVisit,
  inspectLifeRestaurantSettlement,
  lifeRestaurantDiningScope as scope,
  lifeRestaurantDiningStorageKey,
  readLifeRestaurantVisit,
} from "../apps/web/src/life-restaurant-dining.ts";
import {
  restaurantMealMenu,
  restaurantMealStorageKey,
  type RestaurantDishId,
  type RestaurantMealAction,
} from "../apps/web/src/restaurant-meal.ts";
import { postLifeWalletEntry } from "../packages/core/life-wallet.ts";
import type { InventoryState } from "../packages/core/inventory.ts";

const visitId = "fedb1234-5678-4aac-abcd-0123456789ab";
const seatId = "restaurant-seat-1";
const lifeWallet: InventoryState = {
  version: 1,
  journey: "beijing",
  fen: 3000,
  openingFen: 0,
  applied: ["life-wage-test"],
  wallet: [{ id: "life-wage-test", deltaFen: 3000, afterFen: 3000 }],
  lines: [],
};

function seated() {
  const visit = createLifeRestaurantVisit(scope, seatId, visitId);
  assert.ok(visit);
  return visit;
}

function billed(dishId: RestaurantDishId) {
  const steps = [
    { type: "call-server" },
    { type: "order", dishId },
    { type: "serve" },
    { type: "eat" },
    { type: "request-bill" },
  ] as const satisfies readonly RestaurantMealAction[];
  return steps.reduce((visit, action) => {
    const next = advanceLifeRestaurantVisit(scope, visit, action);
    assert.ok(next, action.type);
    return next;
  }, seated());
}

test("Life has its own slot and only authored restaurant seats accept a valid visit", () => {
  assert.notEqual(lifeRestaurantDiningStorageKey, restaurantMealStorageKey);
  for (const rejected of [
    { ...scope, mode: "travel" },
    { ...scope, destination: "uk" },
    { ...scope, world: "hutong" },
  ]) {
    assert.equal(
      createLifeRestaurantVisit(rejected, seatId, visitId),
      undefined,
    );
    assert.equal(readLifeRestaurantVisit(rejected, seated()), undefined);
  }
  assert.equal(
    createLifeRestaurantVisit(scope, "fake-seat", visitId),
    undefined,
  );
  assert.equal(
    createLifeRestaurantVisit(scope, seatId, "not-a-uuid"),
    undefined,
  );
  assert.ok(createLifeRestaurantVisit(scope, "restaurant-seat-2", visitId));
});

test("Life visit codec rejects malformed saves, forged prices and injected receipt fields", () => {
  const visit = seated();
  for (const invalid of [
    { ...visit, version: 2 },
    { ...visit, seatId: "life-home-sofa" },
    { ...visit, amountFen: 1 },
    { ...visit, meal: { ...visit.meal, paid: true } },
    { ...visit, meal: { ...visit.meal, dishId: "dumplings" } },
    { ...visit, meal: { ...visit.meal, phase: "bill" } },
    { ...visit, meal: { ...visit.meal, phase: "bill", dishId: "constructor" } },
  ])
    assert.equal(readLifeRestaurantVisit(scope, invalid), undefined);
  assert.deepEqual(
    readLifeRestaurantVisit(scope, JSON.parse(JSON.stringify(visit))),
    visit,
  );
});

test("reuse v7 meal transitions, reject skipped order steps and manual payment confirmation", () => {
  const visit = seated();
  for (const action of [
    null,
    { type: "serve" },
    { type: "order", dishId: "dumplings" },
    { type: "call-server", receiptId: "forged" },
    { type: "request-bill" },
  ])
    assert.equal(advanceLifeRestaurantVisit(scope, visit, action), undefined);
  const menu = advanceLifeRestaurantVisit(scope, visit, {
    type: "call-server",
  });
  assert.equal(menu?.meal.phase, "menu");
  assert.equal(
    advanceLifeRestaurantVisit(scope, menu, {
      type: "order",
      dishId: "constructor",
    }),
    undefined,
  );
  const bill = billed("dumplings");
  assert.equal(bill.meal.phase, "bill");
  assert.equal(
    advanceLifeRestaurantVisit(scope, bill, { type: "payment-confirmed" }),
    undefined,
  );
  assert.equal(visit.meal.phase, "seated");
});

test("derive exact canonical menu terms for both dishes and never debit a second time after spillover", () => {
  for (const dish of ["dumplings", "beefNoodles"] as const) {
    const visit = billed(dish);
    assert.deepEqual(
      inspectLifeRestaurantSettlement(scope, seated(), lifeWallet),
      {
        state: "not-billed",
      },
    );
    const due = inspectLifeRestaurantSettlement(scope, visit, lifeWallet);
    assert.ok(due.state === "due");
    const { terms } = due;
    assert.deepEqual(terms, {
      billId: `restaurant-meal-${visitId}`,
      expenseId: `dining-${visitId}`,
      receiptId: `life-expense-dining-${visitId}`,
      amountFen: restaurantMealMenu[dish].amountFen,
    });
    const committed = postLifeWalletEntry("china", lifeWallet, {
      kind: "expense",
      expenseId: terms.expenseId,
      amountFen: terms.amountFen,
    });
    assert.ok(committed.ok);
    const recovery = inspectLifeRestaurantSettlement(
      scope,
      visit,
      committed.state,
    );
    assert.ok(recovery.state === "recoverable");
    assert.equal(recovery.visit.meal.phase, "paid");
    assert.equal(recovery.visit.seatId, seatId);
    assert.equal(visit.meal.phase, "bill");
    assert.deepEqual(
      inspectLifeRestaurantSettlement(scope, recovery.visit, committed.state),
      {
        state: "paid",
        terms,
        visit: recovery.visit,
      },
    );
    assert.equal(lifeWallet.fen, 3000);
  }
});

test("never accept a paid claim without a matching debit or a debit before billing", () => {
  const billedVisit = billed("dumplings");
  const id = `life-expense-dining-${visitId}`;
  const paidVisit = {
    ...billedVisit,
    meal: { ...billedVisit.meal, phase: "paid" },
  };
  assert.deepEqual(
    inspectLifeRestaurantSettlement(scope, paidVisit, lifeWallet),
    {
      state: "inconsistent",
    },
  );
  const wrongDebit = {
    ...lifeWallet,
    fen: 2999,
    applied: [...lifeWallet.applied, id],
    wallet: [...lifeWallet.wallet, { id, deltaFen: -1, afterFen: 2999 }],
  };
  assert.deepEqual(
    inspectLifeRestaurantSettlement(scope, billedVisit, wrongDebit),
    {
      state: "inconsistent",
    },
  );
  assert.deepEqual(
    inspectLifeRestaurantSettlement(scope, billedVisit, {
      ...lifeWallet,
      applied: [...lifeWallet.applied, id],
    }),
    { state: "inconsistent" },
  );
  const committed = postLifeWalletEntry("china", lifeWallet, {
    kind: "expense",
    expenseId: `dining-${visitId}`,
    amountFen: restaurantMealMenu.dumplings.amountFen,
  });
  assert.ok(committed.ok);
  assert.deepEqual(
    inspectLifeRestaurantSettlement(scope, seated(), committed.state),
    {
      state: "inconsistent",
    },
  );
});

test("does not use a Travel receipt or a nonzero-opening inventory to settle a Life bill", () => {
  const visit = billed("dumplings");
  const id = `restaurant-meal-${visitId}`;
  const walletWithUnrelatedReceipt = {
    ...lifeWallet,
    fen: 1200,
    applied: [...lifeWallet.applied, id],
    wallet: [...lifeWallet.wallet, { id, deltaFen: -1800, afterFen: 1200 }],
  };
  assert.equal(
    inspectLifeRestaurantSettlement(scope, visit, walletWithUnrelatedReceipt)
      .state,
    "due",
  );
  assert.equal(
    inspectLifeRestaurantSettlement(scope, visit, {
      ...lifeWallet,
      openingFen: 3000,
      applied: [],
      wallet: [],
    }).state,
    "inconsistent",
  );
});

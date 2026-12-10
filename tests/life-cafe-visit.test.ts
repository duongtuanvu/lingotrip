import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceLifeCafeVisit,
  createLifeCafeVisit,
  inspectLifeCafeSettlement,
  lifeCafeBill,
  lifeCafeMenu,
  lifeCafeScope as scope,
  lifeCafeVisitStorageKey,
  readLifeCafeVisit,
  type LifeCafeDrinkId,
  type LifeCafeVisitAction,
} from "../apps/web/src/life-cafe-visit.ts";
import { lifeRestaurantDiningStorageKey } from "../apps/web/src/life-restaurant-dining.ts";
import { restaurantMealStorageKey } from "../apps/web/src/restaurant-meal.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import { postLifeWalletEntry } from "../packages/core/life-wallet.ts";

const id = "fedb1234-5678-4aac-abcd-0123456789ab";
const wallet: InventoryState = {
  version: 1,
  journey: "beijing",
  fen: 3000,
  openingFen: 0,
  applied: ["life-wage-test"],
  wallet: [{ id: "life-wage-test", deltaFen: 3000, afterFen: 3000 }],
  lines: [],
};

function menu() {
  const visit = createLifeCafeVisit(scope, id);
  assert.ok(visit);
  return visit;
}
function throughBill(drinkId: LifeCafeDrinkId) {
  const actions = [
    { type: "order", drinkId },
    { type: "pickup" },
    { type: "drink" },
    { type: "request-bill" },
  ] as const satisfies readonly LifeCafeVisitAction[];
  return actions.reduce((visit, action) => {
    const next = advanceLifeCafeVisit(scope, visit, action);
    assert.ok(next, action.type);
    return next;
  }, menu());
}

test("only the China Life cafe admits UUID visits and uses its own slot", () => {
  assert.notEqual(lifeCafeVisitStorageKey, restaurantMealStorageKey);
  assert.notEqual(lifeCafeVisitStorageKey, lifeRestaurantDiningStorageKey);
  assert.equal(createLifeCafeVisit(scope, "invalid"), undefined);
  for (const offsite of [
    { ...scope, mode: "travel" },
    { ...scope, destination: "uk" },
    { ...scope, world: "restaurant" },
  ]) {
    assert.equal(createLifeCafeVisit(offsite, id), undefined);
    assert.equal(readLifeCafeVisit(offsite, menu()), undefined);
  }
  assert.deepEqual(
    readLifeCafeVisit(scope, JSON.parse(JSON.stringify(menu()))),
    menu(),
  );
});

test("cannot skip pickup/drinking, reselect drinks or request a caller-supplied payment", () => {
  for (const command of [
    null,
    { type: "pay" },
    { type: "pickup" },
    { type: "drink" },
    { type: "request-bill" },
    { type: "payment-confirmed" },
    { type: "order", drinkId: "constructor" },
    { type: "order", drinkId: "fruitJuice", amountFen: 1 },
  ])
    assert.equal(advanceLifeCafeVisit(scope, menu(), command), undefined);
  const ordered = advanceLifeCafeVisit(scope, menu(), {
    type: "order",
    drinkId: "fruitJuice",
  });
  assert.equal(ordered?.phase, "ordered");
  assert.equal(
    advanceLifeCafeVisit(scope, ordered, {
      type: "order",
      drinkId: "unsweetenedCoffee",
    }),
    undefined,
  );
  assert.equal(
    advanceLifeCafeVisit(scope, ordered, { type: "drink" }),
    undefined,
  );
  const picked = advanceLifeCafeVisit(scope, ordered, { type: "pickup" });
  assert.equal(picked?.phase, "picked-up");
  assert.equal(
    advanceLifeCafeVisit(scope, picked, { type: "pickup" }),
    undefined,
  );
  assert.equal(
    advanceLifeCafeVisit(scope, picked, { type: "request-bill" }),
    undefined,
  );
  const drank = advanceLifeCafeVisit(scope, picked, { type: "drink" });
  assert.equal(drank?.phase, "drunk");
  assert.equal(lifeCafeBill(scope, drank), undefined);
  assert.equal(
    inspectLifeCafeSettlement(scope, drank, wallet).state,
    "not-billed",
  );
});

test("codec rejects unknown versions, extra terms and impossible phase/drink pairs", () => {
  const billed = throughBill("fruitJuice");
  for (const malformed of [
    { ...menu(), drinkId: "fruitJuice" },
    { ...billed, drinkId: "unknown" },
    { ...billed, drinkId: undefined },
    { ...billed, phase: "served" },
    { ...billed, version: 2 },
    { ...billed, amountFen: 1 },
    { ...billed, receiptId: "fake" },
  ])
    assert.equal(readLifeCafeVisit(scope, malformed), undefined);
});

test("both authored drinks derive exact integer-fen prices and recover only their own single Life debit", () => {
  for (const drinkId of ["unsweetenedCoffee", "fruitJuice"] as const) {
    const billed = throughBill(drinkId);
    const before = JSON.stringify({ billed, wallet });
    const amountFen = lifeCafeMenu[drinkId].amountFen;
    assert.equal(amountFen, drinkId === "unsweetenedCoffee" ? 1200 : 900);
    assert.deepEqual(lifeCafeBill(scope, billed), {
      billId: `cafe-${id}`,
      amountFen,
    });
    const due = inspectLifeCafeSettlement(scope, billed, wallet);
    assert.equal(due.state, "due");
    assert.deepEqual(due.terms, {
      billId: `cafe-${id}`,
      expenseId: `cafe-${id}`,
      receiptId: `life-expense-cafe-${id}`,
      amountFen,
    });
    const paid = postLifeWalletEntry("china", wallet, {
      kind: "expense",
      expenseId: due.terms.expenseId,
      amountFen,
    });
    assert.ok(paid.ok);
    assert.equal(paid.state.fen, wallet.fen - amountFen);
    const recovery = inspectLifeCafeSettlement(scope, billed, paid.state);
    assert.equal(recovery.state, "recoverable");
    assert.equal(recovery.visit.phase, "paid");
    assert.equal(
      inspectLifeCafeSettlement(scope, recovery.visit, paid.state).state,
      "paid",
    );
    assert.equal(JSON.stringify({ billed, wallet }), before);
  }
});

test("inconsistent paid claims, collisions, wrong debit and receipts before billing fail closed", () => {
  const billed = throughBill("fruitJuice");
  const receiptId = `life-expense-cafe-${id}`;
  const wrong = postLifeWalletEntry("china", wallet, {
    kind: "expense",
    expenseId: `cafe-${id}`,
    amountFen: 1,
  });
  assert.ok(wrong.ok);
  const correct = postLifeWalletEntry("china", wallet, {
    kind: "expense",
    expenseId: `cafe-${id}`,
    amountFen: 900,
  });
  assert.ok(correct.ok);
  for (const [visit, checkWallet] of [
    [{ ...billed, phase: "paid" }, wallet],
    [billed, wrong.state],
    [billed, { ...wallet, applied: [...wallet.applied, receiptId] }],
    [menu(), correct.state],
    [billed, { ...wallet, openingFen: 3000, applied: [], wallet: [] }],
  ])
    assert.equal(
      inspectLifeCafeSettlement(scope, visit, checkWallet).state,
      "inconsistent",
    );
  const separate = postLifeWalletEntry("china", wallet, {
    kind: "expense",
    expenseId: `dining-${id}`,
    amountFen: 900,
  });
  assert.ok(separate.ok);
  assert.equal(
    inspectLifeCafeSettlement(scope, billed, separate.state).state,
    "due",
  );
});

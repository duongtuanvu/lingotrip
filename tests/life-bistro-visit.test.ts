import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceLifeBistroVisit,
  canOrderLifeBistroDrink,
  createLifeBistroVisit,
  inspectLifeBistroSettlement,
  isLifeBistroOpen,
  lifeBistroBill,
  lifeBistroHours,
  lifeBistroMenu,
  lifeBistroScope,
  lifeBistroVisitStorageKey,
  readLifeBistroVisit,
  type LifeBistroDrinkId,
  type LifeBistroVisit,
} from "../apps/web/src/life-bistro-visit.ts";
import {
  inspectLifeCafeSettlement,
  lifeCafeScope,
  lifeCafeVisitStorageKey,
  readLifeCafeVisit,
} from "../apps/web/src/life-cafe-visit.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import { postLifeWalletEntry } from "../packages/core/life-wallet.ts";

const id = "01234567-8901-4aac-abcd-123456789012";
const wallet: InventoryState = {
  version: 1,
  journey: "beijing",
  fen: 2500,
  openingFen: 0,
  applied: ["life-wage-test"],
  wallet: [{ id: "life-wage-test", deltaFen: 2500, afterFen: 2500 }],
  lines: [],
};
function ordered(drinkId: LifeBistroDrinkId): LifeBistroVisit {
  const menu = createLifeBistroVisit(lifeBistroScope, id);
  assert.ok(menu);
  const visit = advanceLifeBistroVisit(lifeBistroScope, menu, {
    type: "order",
    drinkId,
  });
  assert.ok(visit && visit.phase === "ordered");
  return visit;
}
function billed(drinkId: LifeBistroDrinkId) {
  const actions = [
    { type: "pickup" },
    { type: "drink" },
    { type: "request-bill" },
  ] as const;
  return actions.reduce<LifeBistroVisit>((visit, action) => {
    const next = advanceLifeBistroVisit(lifeBistroScope, visit, action);
    assert.ok(next);
    return next;
  }, ordered(drinkId));
}

test("Bistro accepts only its scoped v1 visit and its own nonalcoholic catalog", () => {
  assert.equal(
    lifeBistroVisitStorageKey,
    "lingotrip:life:bistro-visit:v1:china",
  );
  assert.notEqual(lifeBistroVisitStorageKey, lifeCafeVisitStorageKey);
  assert.deepEqual(Object.keys(lifeBistroMenu), ["hotBlackTea", "warmSoyMilk"]);
  assert.equal(createLifeBistroVisit(lifeBistroScope, "short"), undefined);
  for (const scope of [
    lifeCafeScope,
    { ...lifeBistroScope, mode: "travel" },
    { ...lifeBistroScope, destination: "uk" },
  ]) {
    assert.equal(createLifeBistroVisit(scope, id), undefined);
    assert.equal(readLifeBistroVisit(scope, ordered("hotBlackTea")), undefined);
  }
  assert.equal(
    readLifeCafeVisit(lifeCafeScope, ordered("hotBlackTea")),
    undefined,
  );
  assert.equal(
    readLifeBistroVisit(lifeBistroScope, {
      ...ordered("hotBlackTea"),
      drinkId: "hotTea",
    }),
    undefined,
  );
  assert.equal(
    readLifeBistroVisit(lifeBistroScope, {
      ...ordered("hotBlackTea"),
      amountFen: 1,
    }),
    undefined,
  );
  assert.deepEqual(
    readLifeBistroVisit(
      lifeBistroScope,
      JSON.parse(JSON.stringify(ordered("warmSoyMilk"))),
    ),
    ordered("warmSoyMilk"),
  );
});

test("new Bistro orders only open in preview from 18:00 through 21:59, even on later days", () => {
  assert.deepEqual(lifeBistroHours, { opensAt: 1080, closesAt: 1320 });
  for (const day of [0, 4, 12]) {
    for (const [minute, open] of [
      [1079, false],
      [1080, true],
      [1259, true],
      [1319, true],
      [1320, false],
    ] as const) {
      const clock = createLifeClock(day * 1440 + minute);
      assert.equal(isLifeBistroOpen(clock), open);
      for (const drink of ["hotBlackTea", "warmSoyMilk"] as const) {
        assert.equal(canOrderLifeBistroDrink(drink, true, clock), open);
        assert.equal(canOrderLifeBistroDrink(drink, false, clock), false);
      }
    }
  }
  assert.equal(
    canOrderLifeBistroDrink("hotBlackTea", true, {
      version: 2,
      elapsedMinutes: 1190,
    }),
    false,
  );
  assert.equal(
    canOrderLifeBistroDrink("hotBlackTea", "preview", createLifeClock(1190)),
    false,
  );
  assert.equal(
    canOrderLifeBistroDrink("hotTea", true, createLifeClock(1190)),
    false,
  );
});

test("Bistro requires pickup and a drink before bill; existing orders can finish after cutoff", () => {
  assert.equal(
    canOrderLifeBistroDrink("warmSoyMilk", true, createLifeClock(1320)),
    false,
  );
  const visit = ordered("warmSoyMilk");
  for (const action of [
    { type: "drink" },
    { type: "request-bill" },
    { type: "payment-confirmed" },
  ])
    assert.equal(
      advanceLifeBistroVisit(lifeBistroScope, visit, action),
      undefined,
    );
  assert.equal(
    inspectLifeBistroSettlement(lifeBistroScope, visit, wallet).state,
    "not-billed",
  );
  assert.deepEqual(lifeBistroBill(lifeBistroScope, billed("warmSoyMilk")), {
    billId: `bistro-${id}`,
    amountFen: 1000,
  });
});

test("same UUID and exact price in a café receipt never settle Bistro; both venues retain their own receipt", () => {
  const oldCafeBill = { version: 1, phase: "bill", drinkId: "hotTea", id };
  assert.deepEqual(readLifeCafeVisit(lifeCafeScope, oldCafeBill), oldCafeBill);
  const cafe = postLifeWalletEntry("china", wallet, {
    kind: "expense",
    expenseId: `cafe-${id}`,
    amountFen: 800,
  });
  assert.ok(cafe.ok);
  const visit = billed("hotBlackTea");
  const due = inspectLifeBistroSettlement(lifeBistroScope, visit, cafe.state);
  assert.equal(due.state, "due");
  assert.deepEqual(due.terms, {
    billId: `bistro-${id}`,
    expenseId: `bistro-${id}`,
    receiptId: `life-expense-bistro-${id}`,
    amountFen: 800,
  });
  const paid = postLifeWalletEntry("china", cafe.state, {
    kind: "expense",
    expenseId: due.terms.expenseId,
    amountFen: due.terms.amountFen,
  });
  assert.ok(paid.ok);
  const recoverable = inspectLifeBistroSettlement(
    lifeBistroScope,
    visit,
    paid.state,
  );
  assert.equal(recoverable.state, "recoverable");
  assert.equal(
    inspectLifeBistroSettlement(lifeBistroScope, recoverable.visit, paid.state)
      .state,
    "paid",
  );
  const cafeRecovered = inspectLifeCafeSettlement(
    lifeCafeScope,
    oldCafeBill,
    paid.state,
  );
  assert.equal(cafeRecovered.state, "recoverable");
  assert.equal(cafeRecovered.terms.receiptId, `life-expense-cafe-${id}`);
  assert.equal(cafeRecovered.terms.amountFen, 800);
  assert.deepEqual(
    paid.state.wallet.map(({ id }) => id),
    [...wallet.applied, `life-expense-cafe-${id}`, `life-expense-bistro-${id}`],
  );
  assert.equal(paid.state.fen, 900);
});

test("forged paid state or mislabeled Bistro debit never create a recovered receipt", () => {
  const visit = billed("warmSoyMilk");
  assert.equal(
    inspectLifeBistroSettlement(
      lifeBistroScope,
      { ...visit, phase: "paid" },
      wallet,
    ).state,
    "inconsistent",
  );
  const wrong = postLifeWalletEntry("china", wallet, {
    kind: "expense",
    expenseId: `bistro-${id}`,
    amountFen: 800,
  });
  assert.ok(wrong.ok);
  assert.equal(
    inspectLifeBistroSettlement(lifeBistroScope, visit, wrong.state).state,
    "inconsistent",
  );
  assert.equal(
    inspectLifeBistroSettlement(
      lifeBistroScope,
      ordered("hotBlackTea"),
      wrong.state,
    ).state,
    "inconsistent",
  );
});

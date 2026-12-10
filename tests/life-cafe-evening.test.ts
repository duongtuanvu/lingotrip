import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceLifeCafeVisit,
  canOrderLifeCafeDrink,
  createLifeCafeVisit,
  inspectLifeCafeSettlement,
  isLifeCafeEveningDrink,
  isLifeCafeEveningOpen,
  lifeCafeBill,
  lifeCafeEveningWindow,
  lifeCafeMenu,
  lifeCafeScope,
  readLifeCafeVisit,
  type LifeCafeVisit,
  type LifeCafeVisitAction,
} from "../apps/web/src/life-cafe-visit.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import { postLifeWalletEntry } from "../packages/core/life-wallet.ts";

const id = "01234567-8901-4aac-abcd-123456789012";
const balance: InventoryState = {
  version: 1,
  journey: "beijing",
  fen: 1500,
  openingFen: 0,
  applied: ["life-wage-test"],
  wallet: [{ id: "life-wage-test", deltaFen: 1500, afterFen: 1500 }],
  lines: [],
};

test("evening orders follow the same half-open 18:00–21:00 Life window each day", () => {
  assert.deepEqual(lifeCafeEveningWindow, { opensAt: 1080, closesAt: 1260 });
  for (const day of [0, 1, 7]) {
    for (const [minute, open] of [
      [1079, false],
      [1080, true],
      [1259, true],
      [1260, false],
      [1439, false],
    ] as const) {
      const clock = createLifeClock(day * 1440 + minute);
      assert.equal(isLifeCafeEveningOpen(clock), open);
      for (const drink of ["hotTea", "lemonade"] as const)
        assert.equal(canOrderLifeCafeDrink(drink, true, clock), open);
    }
  }
});

test("evening preview and valid clock are both required; daytime ordering is unchanged", () => {
  const evening = createLifeClock(1200);
  assert.equal(isLifeCafeEveningDrink("lemonade"), true);
  assert.equal(isLifeCafeEveningDrink("hotTea"), true);
  for (const raw of [null, undefined, false, "preview", "true", 1])
    assert.equal(canOrderLifeCafeDrink("hotTea", raw, evening), false);
  for (const raw of [
    undefined,
    null,
    { version: 2, elapsedMinutes: 1200 },
    { version: 1, elapsedMinutes: -1 },
    { version: 1, elapsedMinutes: 1200.3 },
    1200,
  ]) {
    assert.equal(isLifeCafeEveningOpen(raw), false);
    assert.equal(canOrderLifeCafeDrink("lemonade", true, raw), false);
    for (const daytime of ["unsweetenedCoffee", "fruitJuice"] as const) {
      assert.equal(isLifeCafeEveningDrink(daytime), false);
      assert.equal(canOrderLifeCafeDrink(daytime, false, raw), true);
    }
  }
  for (const unknown of [null, undefined, "constructor", "hot tea", 0])
    assert.equal(canOrderLifeCafeDrink(unknown, true, evening), false);
});

test("an already-ordered evening drink can be loaded, picked up, served and billed after cutoff", () => {
  for (const drinkId of ["hotTea", "lemonade"] as const) {
    const open = createLifeClock(1259);
    const closed = createLifeClock(1260);
    assert.equal(canOrderLifeCafeDrink(drinkId, true, open), true);
    assert.equal(canOrderLifeCafeDrink(drinkId, true, closed), false);
    const placed = advanceLifeCafeVisit(
      lifeCafeScope,
      createLifeCafeVisit(lifeCafeScope, id),
      { type: "order", drinkId },
    );
    assert.equal(placed?.phase, "ordered");
    assert.deepEqual(
      readLifeCafeVisit(lifeCafeScope, JSON.parse(JSON.stringify(placed))),
      placed,
    );
    assert.equal(
      inspectLifeCafeSettlement(lifeCafeScope, placed, balance).state,
      "not-billed",
    );

    const steps = [
      { type: "pickup" },
      { type: "drink" },
      { type: "request-bill" },
    ] as const satisfies readonly LifeCafeVisitAction[];
    const billed = steps.reduce<LifeCafeVisit>((current, action) => {
      const next = advanceLifeCafeVisit(lifeCafeScope, current, action);
      assert.ok(next);
      return next;
    }, placed);
    const amountFen = drinkId === "hotTea" ? 800 : 1000;
    assert.equal(lifeCafeMenu[drinkId].amountFen, amountFen);
    assert.deepEqual(lifeCafeBill(lifeCafeScope, billed), {
      billId: `cafe-${id}`,
      amountFen,
    });
    const due = inspectLifeCafeSettlement(lifeCafeScope, billed, balance);
    assert.equal(due.state, "due");
    const debit = postLifeWalletEntry("china", balance, {
      kind: "expense",
      expenseId: due.terms.expenseId,
      amountFen,
    });
    assert.ok(debit.ok);
    const resumed = inspectLifeCafeSettlement(
      lifeCafeScope,
      billed,
      debit.state,
    );
    assert.equal(resumed.state, "recoverable");
    assert.equal(resumed.visit.phase, "paid");
    assert.equal(
      inspectLifeCafeSettlement(lifeCafeScope, resumed.visit, debit.state)
        .state,
      "paid",
    );
    assert.equal(debit.state.fen, 1500 - amountFen);
    assert.equal(debit.state.wallet.length, balance.wallet.length + 1);
  }
});

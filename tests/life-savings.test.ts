import assert from "node:assert/strict";
import { test } from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  transactInventory,
  type InventoryState,
} from "../packages/core/inventory.ts";
import {
  applyLifeSavings,
  checkLifeSavingsReserve,
  readLifeSavingsReserve,
  quoteLifeSavings,
  readLifeSavings,
  type LifeSavingsAction,
} from "../packages/core/life-savings.ts";

const wallet = (fen = 1000): InventoryState => ({
  version: 1,
  journey: "beijing",
  openingFen: fen,
  fen,
  lines: [],
  wallet: [],
  applied: [],
});
const monday = createLifeClock();
const weekTwo = createLifeClock(10080);
const deposit = { type: "deposit" } as const;
const returnWeekOne = { type: "return", originWeek: 1 } as const;
function move(
  before: InventoryState,
  clock = monday,
  action: LifeSavingsAction = deposit,
) {
  const quote = quoteLifeSavings(before, clock, action);
  assert.ok(quote.ok);
  const after = applyLifeSavings(before, clock, quote.quote);
  assert.ok(after.ok);
  return after.state;
}

test("Life savings posts one journal row per simulated week and returns a specific lot whole", () => {
  const after = move(wallet());
  assert.deepEqual(after.wallet, [
    { id: "life-savings-deposit-w1", deltaFen: -500, afterFen: 500 },
  ]);
  assert.deepEqual(readLifeSavings(after, monday), {
    state: "ready",
    week: 1,
    spendableFen: 500,
    savingsFen: 500,
    depositedThisWeek: true,
    openWeeks: [1],
  });
  const second = move(after, weekTwo);
  assert.deepEqual(readLifeSavings(second, weekTwo), {
    state: "ready",
    week: 2,
    spendableFen: 0,
    savingsFen: 1000,
    depositedThisWeek: true,
    openWeeks: [1, 2],
  });
  const returned = move(second, weekTwo, returnWeekOne);
  assert.deepEqual(returned.wallet.at(-1), {
    id: "life-savings-return-w1",
    deltaFen: 500,
    afterFen: 500,
  });
  assert.deepEqual(quoteLifeSavings(returned, weekTwo, returnWeekOne), {
    ok: false,
    reason: "unavailable",
  });
  assert.deepEqual(
    quoteLifeSavings(move(after, monday, returnWeekOne), monday, deposit),
    { ok: false, reason: "already-deposited" },
  );
});

test("other journal rows remain intact and weeks without deposit have no interest or automatic transfer", () => {
  const wage = transactInventory(wallet(), {
    id: "life-wage-example",
    type: "credit",
    fen: 600,
  });
  assert.ok(wage.ok);
  const rent = transactInventory(wage.state, {
    id: "life-expense-rent",
    type: "debit",
    fen: 300,
  });
  assert.ok(rent.ok);
  const after = move(rent.state);
  assert.deepEqual(after.wallet.slice(0, 2), rent.state.wallet);
  assert.deepEqual(readLifeSavings(after, createLifeClock(100800)), {
    state: "ready",
    week: 11,
    spendableFen: 800,
    savingsFen: 500,
    depositedThisWeek: false,
    openWeeks: [1],
  });
  assert.equal(after.fen, 800);
});

test("invalid scope, funds and future lot cannot quote", () => {
  assert.deepEqual(quoteLifeSavings(wallet(400), monday, deposit), {
    ok: false,
    reason: "insufficient-funds",
  });
  assert.deepEqual(
    quoteLifeSavings({ ...wallet(0), journey: "london" }, monday, deposit),
    { ok: false, reason: "invalid" },
  );
  assert.deepEqual(
    quoteLifeSavings(wallet(), monday, { type: "return", originWeek: 2 }),
    { ok: false, reason: "invalid" },
  );
  assert.deepEqual(
    readLifeSavings(wallet(), { version: 1, elapsedMinutes: NaN }),
    { state: "invalid" },
  );
});

test("reserved identifiers, malformed signs/amounts and unmatched lots fail closed", () => {
  for (const [id, type, fen] of [
    ["life-savings-deposit-w1", "credit", 500],
    ["life-savings-deposit-w1", "debit", 550],
    ["life-savings-return-w1", "credit", 500],
    ["life-savings-deposit-w01", "debit", 500],
    ["life-savings-deposit-w2", "debit", 500],
    ["life-savings-skip", "debit", 500],
  ] as const) {
    const corrupted = transactInventory(wallet(), { id, type, fen });
    assert.ok(corrupted.ok);
    assert.deepEqual(readLifeSavings(corrupted.state, monday), {
      state: "invalid",
    });
  }
  assert.deepEqual(
    readLifeSavings(
      { ...wallet(), applied: ["life-savings-deposit-w1"] },
      monday,
    ),
    { state: "invalid" },
  );
});

test("quoted changes cannot cross a week, substitute a ledger, tamper with a quote, or replay", () => {
  const a = transactInventory(wallet(), {
    id: "life-wage-a",
    type: "credit",
    fen: 400,
  });
  const b = transactInventory(wallet(), {
    id: "life-wage-b",
    type: "credit",
    fen: 400,
  });
  assert.ok(a.ok && b.ok);
  const quote = quoteLifeSavings(a.state, monday, deposit);
  assert.ok(quote.ok);
  for (const result of [
    applyLifeSavings(b.state, monday, quote.quote),
    applyLifeSavings(a.state, weekTwo, quote.quote),
    applyLifeSavings(a.state, monday, { ...quote.quote, amountFen: 1 }),
    applyLifeSavings(move(a.state), monday, quote.quote),
  ])
    assert.deepEqual(result, { ok: false, reason: "changed" });
});

test("reserve keeps one future journal slot per lot plus declared meal slots", () => {
  const full = wallet();
  full.applied = Array.from({ length: 4094 }, (_, i) => `unrelated-${i}`);
  const after = move(full);
  assert.deepEqual(readLifeSavingsReserve(after), {
    state: "ready",
    spendableFen: 500,
    savingsFen: 500,
    openWeeks: [1],
    appliedCount: 4095,
  });
  assert.deepEqual(checkLifeSavingsReserve(after), { ok: true });
  assert.deepEqual(checkLifeSavingsReserve(after, 1), {
    ok: false,
    reason: "capacity",
  });
  const returned = move(after, monday, returnWeekOne);
  assert.equal(returned.applied.length, 4096);
  assert.deepEqual(checkLifeSavingsReserve(returned), { ok: true });
  assert.deepEqual(checkLifeSavingsReserve(returned, -1), {
    ok: false,
    reason: "invalid",
  });
  const nearFull = { ...full, applied: [...full.applied, "next-unrelated"] };
  assert.deepEqual(quoteLifeSavings(nearFull, monday, deposit), {
    ok: false,
    reason: "capacity",
  });
});

test("read preserves existing over-limit saves but candidates reserve combined headroom", () => {
  const after = move(wallet(10_000_000));
  assert.deepEqual(checkLifeSavingsReserve(after), { ok: true });
  const oversizedOld = transactInventory(after, {
    id: "past-wage",
    type: "credit",
    fen: 1,
  });
  assert.ok(oversizedOld.ok);
  assert.equal(readLifeSavingsReserve(oversizedOld.state).state, "ready");
  assert.equal(readLifeSavings(oversizedOld.state, monday).state, "ready");
  assert.deepEqual(checkLifeSavingsReserve(oversizedOld.state), {
    ok: false,
    reason: "capacity",
  });
  const repaired = transactInventory(oversizedOld.state, {
    id: "new-expense",
    type: "debit",
    fen: 1,
  });
  assert.ok(repaired.ok);
  assert.deepEqual(checkLifeSavingsReserve(repaired.state), { ok: true });
  assert.deepEqual(checkLifeSavingsReserve(wallet(10_000_000)), { ok: true });
});

test("no-clock reserve rejects malformed and impossible savings rows", () => {
  for (const id of [
    "life-savings-deposit-w01",
    "life-savings-deposit-w9007199254740990",
  ]) {
    const bad = transactInventory(wallet(), { id, type: "debit", fen: 500 });
    assert.ok(bad.ok);
    assert.deepEqual(readLifeSavingsReserve(bad.state), { state: "invalid" });
    assert.deepEqual(checkLifeSavingsReserve(bad.state), {
      ok: false,
      reason: "invalid",
    });
  }
});

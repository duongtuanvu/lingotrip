import assert from "node:assert/strict";
import test from "node:test";
import {
  readInventory,
  type InventoryState,
} from "../packages/core/inventory.ts";
import { postLifeWalletEntry } from "../packages/core/life-wallet.ts";

const wallet = (openingFen: number): InventoryState => ({
  version: 1,
  journey: "beijing",
  openingFen,
  fen: openingFen,
  wallet: [],
  lines: [],
  applied: [],
});

test("wage and expense share the existing fen ledger but have separate IDs", () => {
  const original = wallet(0);
  const credited = postLifeWalletEntry("china", original, {
    kind: "wage",
    shiftId: "day-2",
    amountFen: 5000,
  });
  assert.ok(credited.ok);
  const debited = postLifeWalletEntry("china", credited.state, {
    kind: "expense",
    expenseId: "day-2",
    amountFen: 350,
  });
  assert.ok(debited.ok);
  assert.deepEqual(debited.state.wallet, [
    { id: "life-wage-day-2", deltaFen: 5000, afterFen: 5000 },
    { id: "life-expense-day-2", deltaFen: -350, afterFen: 4650 },
  ]);
  assert.deepEqual(original, wallet(0));
  assert.deepEqual(readInventory(debited.state, "beijing"), debited.state);
});

test("the same occurrence cannot pay again after serialization, even at another amount", () => {
  for (const entry of [
    { kind: "wage", shiftId: "week-1-shift-1", amountFen: 100 },
    { kind: "expense", expenseId: "room-day-1", amountFen: 100 },
  ] as const) {
    const initial = postLifeWalletEntry("china", wallet(100), entry);
    assert.ok(initial.ok);
    const restored = readInventory(
      JSON.parse(JSON.stringify(initial.state)),
      "beijing",
    );
    assert.ok(restored);
    assert.deepEqual(
      postLifeWalletEntry("china", restored, {
        ...entry,
        amountFen: 42,
      }),
      { ok: false, reason: "duplicate" },
    );
    assert.deepEqual(restored, initial.state);
  }
});

test("unsupported currency and invalid wallet data are not silently replaced", () => {
  const entry = { kind: "wage", shiftId: "day-1", amountFen: 100 } as const;
  const beijing = wallet(0);
  const london = { ...beijing, journey: "london" } as const;
  for (const result of [
    postLifeWalletEntry("uk", london, entry),
    postLifeWalletEntry("uk", beijing, entry),
    postLifeWalletEntry("china", london, entry),
    postLifeWalletEntry("china", { ...beijing, fen: 9 }, entry),
    postLifeWalletEntry("china", beijing, { ...entry, shiftId: "white space" }),
    postLifeWalletEntry("china", beijing, {
      ...entry,
      shiftId: "a".repeat(52),
    }),
  ])
    assert.deepEqual(result, { ok: false, reason: "invalid" });
  assert.deepEqual(beijing, wallet(0));
});

test("rejects non-integer amounts, integer overflow and insufficient funds", () => {
  const original = wallet(9999999);
  const entry = { kind: "wage", shiftId: "day-1", amountFen: 2 } as const;
  for (const amountFen of [
    0,
    -1,
    0.25,
    NaN,
    Infinity,
    Number.MAX_SAFE_INTEGER + 1,
  ]) {
    assert.deepEqual(
      postLifeWalletEntry("china", original, {
        ...entry,
        amountFen,
      }),
      { ok: false, reason: "invalid" },
    );
  }
  assert.deepEqual(postLifeWalletEntry("china", original, entry), {
    ok: false,
    reason: "balance",
  });
  assert.deepEqual(
    postLifeWalletEntry("china", wallet(2), {
      kind: "expense",
      expenseId: "day-1",
      amountFen: 3,
    }),
    { ok: false, reason: "balance" },
  );
  assert.deepEqual(original, wallet(9999999));
});

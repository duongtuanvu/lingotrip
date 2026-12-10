import assert from "node:assert/strict";
import test from "node:test";
import {
  loadLifeWallet,
  writeLifeApartmentRenewal,
  writeLifeHomeMeal,
  writeLifeSavings,
  writeLifeWallet,
} from "../apps/web/src/life-wallet-storage.ts";
import {
  confirmApartmentLease,
  quoteApartmentLease,
  readApartmentLease,
} from "../packages/core/life-apartment-lease.ts";
import { quoteApartmentRenewal } from "../packages/core/life-apartment-renewal.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import { lifeHomeMealReservedEntries } from "../packages/core/life-home-meal.ts";
import {
  applyLifeSavings,
  quoteLifeSavings,
  readLifeSavingsReserve,
} from "../packages/core/life-savings.ts";
import { lifeHome } from "../packages/core/life-worlds.ts";
import {
  readInventory,
  type InventoryState,
} from "../packages/core/inventory.ts";

const scope = {
  mode: "life",
  destination: "china",
  world: lifeHome.world,
  preview: true,
} as const;
const walletKey = "lingotrip:life:wallet:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const elapsedMinutes = 12 * 1440 + 720;
const clock = createLifeClock(elapsedMinutes);
const live = {
  ...scope,
  visible: true,
  active: true,
  layered: true,
  navigating: false,
  walletOpen: true,
  sceneEpoch: 14,
};
const originalLease = "life-expense-apartment-lease-d1";

function initial(appliedCount: number, totalFen: number) {
  // Reconstruct an ordinary journal of small past wage/expense movements,
  // including all before/after accounting, rather than pad with phantom IDs.
  const historyCount = appliedCount - 2;
  let fen = 0;
  const rows: InventoryState["wallet"] = [];
  for (let i = 0; i < historyCount - 1; i++) {
    const deltaFen = i % 2 === 0 ? 1 : -1;
    fen += deltaFen;
    rows.push({
      id: `life-${deltaFen > 0 ? "wage" : "expense"}-old-${i}`,
      deltaFen,
      afterFen: fen,
    });
  }
  rows.push({
    id: "life-wage-initial",
    deltaFen: totalFen + 3500 - fen,
    afterFen: totalFen + 3500,
  });
  const state = readInventory(
    {
      version: 1,
      journey: "beijing",
      openingFen: 0,
      fen: totalFen + 3500,
      wallet: rows,
      applied: rows.map(({ id }) => id),
      lines: [
        { kind: "stack", item: "tomato", owner: "player", count: 2 },
        { kind: "stack", item: "egg", owner: "player", count: 2 },
      ],
    },
    "beijing",
  );
  assert.ok(state);
  const dayOne = createLifeClock(480);
  const lease = quoteApartmentLease(scope, state, dayOne);
  assert.ok(lease);
  const rented = confirmApartmentLease(scope, state, dayOne, lease);
  assert.ok(rented.ok);
  const deposit = quoteLifeSavings(rented.state, dayOne, { type: "deposit" });
  assert.ok(deposit.ok);
  const withSavings = applyLifeSavings(rented.state, dayOne, deposit.quote);
  assert.ok(withSavings.ok);
  assert.equal(withSavings.state.applied.length, appliedCount);
  assert.equal(withSavings.state.fen, totalFen - 500);
  return withSavings.state;
}

function fixture(inventory: InventoryState) {
  const records = new Map([
    [
      walletKey,
      JSON.stringify({ version: 1, destination: "china", inventory }),
    ],
    [clockKey, JSON.stringify({ version: 1, destination: "china", clock })],
  ]);
  const writes: string[] = [];
  const io = {
    getItem: (key: string) => records.get(key) ?? null,
    setItem: (key: string, value: string) => {
      writes.push(key);
      records.set(key, value);
    },
  };
  const locks = {
    async request(_key: string, callback: (value: unknown) => unknown) {
      return callback(undefined);
    },
  } as Pick<LockManager, "request">;
  const transact = (
    entry: Extract<
      Parameters<typeof writeLifeWallet>[1],
      { kind: "transact" }
    >["entry"],
  ) => {
    const state = loadLifeWallet(scope, io);
    assert.equal(state.state, "saved");
    return writeLifeWallet(
      scope,
      { kind: "transact", expectedRevision: state.revision, entry },
      io,
      locks,
    );
  };
  const returnSavings = () => {
    const state = loadLifeWallet(scope, io);
    assert.equal(state.state, "saved");
    const quote = quoteLifeSavings(state.inventory, clock, {
      type: "return",
      originWeek: 1,
    });
    assert.ok(quote.ok);
    return writeLifeSavings(
      scope,
      {
        quote: quote.quote,
        sceneEpoch: live.sceneEpoch,
        getPresence: () => live,
      },
      io,
      locks,
    );
  };
  const meal = (
    base: number,
    action: Parameters<typeof writeLifeHomeMeal>[1]["action"],
  ) => {
    const state = loadLifeWallet(scope, io);
    assert.equal(state.state, "saved");
    const atTable = action === "eat" || action === "serve";
    const target = atTable ? lifeHome.table : lifeHome.kitchen;
    return writeLifeHomeMeal(
      scope,
      {
        action,
        target,
        base,
        expectedRevision: state.revision,
        expectedLeaseId: originalLease,
        sceneEpoch: live.sceneEpoch,
        getPresence: () => ({
          ...live,
          target,
          player: atTable ? { x: 6.9, y: 6.93 } : { x: 7.1, y: 1.68 },
          objects: [
            atTable
              ? { id: target, kind: "object", visible: true, x: 6.9, y: 5.98 }
              : { id: target, kind: "object", visible: true, x: 7.1, y: 0.73 },
          ],
        }),
      },
      io,
      locks,
    );
  };
  return { records, writes, io, locks, transact, returnSavings, meal };
}

const capacity = { state: "rejected", reason: "capacity" };
const wage = { kind: "wage", shiftId: "another-shift", amountFen: 1 } as const;
const expense = {
  kind: "expense",
  expenseId: "some-household-cost",
  amountFen: 1,
} as const;

test("wage, expense and prepaid lease cannot take the last savings-return slot", async () => {
  const state = initial(4095, 10_000);
  const f = fixture(state);
  const snapshot = f.records.get(walletKey);
  assert.deepEqual(await f.transact(wage), capacity);
  assert.deepEqual(await f.transact(expense), capacity);
  const renewal = quoteApartmentRenewal(scope, state, clock);
  assert.ok(renewal);
  assert.deepEqual(
    await writeLifeApartmentRenewal(
      scope,
      {
        quote: renewal,
        sceneEpoch: live.sceneEpoch,
        getPresence: () => ({
          ...live,
          target: lifeHome.leaseDesk,
          player: { x: 2.56, y: 6.42 },
          objects: [
            {
              id: lifeHome.leaseDesk,
              kind: "object",
              visible: true,
              x: 1.61,
              y: 6.42,
            },
          ],
        }),
      },
      f.io,
      f.locks,
    ),
    capacity,
  );
  assert.equal(f.records.get(walletKey), snapshot);
  assert.deepEqual(f.writes, []);
  const restored = await f.returnSavings();
  assert.equal(restored.state, "saved");
  assert.equal(restored.revision, 4096);
  assert.equal(restored.inventory.fen, 10_000);
  assert.deepEqual(restored.inventory.wallet.slice(0, -1), state.wallet);
  assert.equal(
    readApartmentLease(scope, restored.inventory, clock)?.id,
    originalLease,
  );
  assert.deepEqual(f.writes, [walletKey]);
});

test("a wage cannot claim the reserved 500 fen of balance headroom", async () => {
  const state = initial(5, 9_996_500);
  const f = fixture(state);
  const cap = { kind: "wage", shiftId: "at-cap", amountFen: 3500 } as const;
  const credited = await f.transact(cap);
  assert.equal(credited.state, "saved");
  assert.equal(credited.inventory.fen, 9_999_500);
  const before = f.records.get(walletKey);
  assert.deepEqual(await f.transact(wage), capacity);
  assert.equal(f.records.get(walletKey), before);
  const restored = await f.returnSavings();
  assert.equal(restored.state, "saved");
  assert.equal(restored.inventory.fen, 10_000_000);
  assert.deepEqual(f.writes, [walletKey, walletKey]);
});

test("an existing meal keeps all four reserved steps as savings takes its own final slot", async () => {
  const base = 4090;
  const state = initial(base, 10_000);
  const f = fixture(state);
  const started = await f.meal(base, "prep");
  assert.equal(started.state, "saved");
  assert.equal(lifeHomeMealReservedEntries(scope, started.inventory), 4);
  const before = f.records.get(walletKey);
  assert.deepEqual(await f.transact(expense), capacity);
  assert.equal(f.records.get(walletKey), before);
  const restored = await f.returnSavings();
  assert.equal(restored.state, "saved");
  assert.equal(lifeHomeMealReservedEntries(scope, restored.inventory), 4);
  assert.deepEqual(readLifeSavingsReserve(restored.inventory), {
    state: "ready",
    openWeeks: [],
    spendableFen: 10_000,
    savingsFen: 0,
    appliedCount: 4092,
  });
  for (const action of ["cook", "serve", "eat", "clean"] as const)
    assert.equal((await f.meal(base, action)).state, "saved");
  const done = loadLifeWallet(scope, f.io);
  assert.equal(done.state, "saved");
  assert.equal(done.revision, 4096);
  assert.equal(lifeHomeMealReservedEntries(scope, done.inventory), 0);
  assert.equal(
    readApartmentLease(scope, done.inventory, clock)?.id,
    originalLease,
  );
});

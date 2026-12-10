import assert from "node:assert/strict";
import test from "node:test";
import {
  writeLifeHomeCleaning,
  type LifeHomeMealPresence,
} from "../apps/web/src/life-wallet-storage.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import { planLifeHomeCleaning } from "../packages/core/life-home-cleaning.ts";
import { advanceLifeHomeMeal } from "../packages/core/life-home-meal.ts";
import { lifeHome } from "../packages/core/life-worlds.ts";

const scope = {
  mode: "life",
  destination: "china",
  world: lifeHome.world,
} as const;
const clockKey = "lingotrip:life:clock:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const leaseId = "life-expense-apartment-lease-d1";
const clock = { version: 1, elapsedMinutes: 480 } as const;
const encodeClock = (elapsedMinutes: number) =>
  JSON.stringify({
    version: 1,
    destination: "china",
    clock: { version: 1, elapsedMinutes },
  });
const encodeWallet = (inventory: InventoryState) =>
  JSON.stringify({ version: 1, destination: "china", inventory });
const table = {
  id: lifeHome.table,
  kind: "object",
  visible: true,
  x: 6.9,
  y: 5.98,
} as const;
const presence = {
  ...scope,
  active: true,
  layered: true,
  navigating: false,
  sceneEpoch: 3,
  target: lifeHome.table,
  player: { x: 6.9, y: 6.93 },
  objects: [table],
} as const satisfies LifeHomeMealPresence;

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function fixture() {
  const inventory: InventoryState = {
    version: 1,
    journey: "beijing",
    openingFen: 0,
    fen: 6500,
    wallet: [
      { id: "wage-fixture", deltaFen: 10000, afterFen: 10000 },
      { id: leaseId, deltaFen: -3500, afterFen: 6500 },
    ],
    applied: ["wage-fixture", leaseId],
    lines: [
      { kind: "stack", item: "tomato", owner: "player", count: 2 },
      { kind: "stack", item: "egg", owner: "player", count: 2 },
    ],
  };
  const values = new Map([
    [clockKey, encodeClock(clock.elapsedMinutes)],
    [walletKey, encodeWallet(inventory)],
    ["unrelated-save", "preserved"],
  ]);
  const writes: string[] = [];
  const lockOrder: string[] = [];
  const queue = new Map<string, Promise<unknown>>();
  const locks = {
    request(name: string, callback: (lock: unknown) => unknown) {
      lockOrder.push(name);
      const outcome = (queue.get(name) ?? Promise.resolve())
        .catch(() => undefined)
        .then(() => callback(undefined));
      queue.set(name, outcome);
      return outcome;
    },
  } as Pick<LockManager, "request">;
  const storage = {
    getItem: (name: string) => values.get(name) ?? null,
    setItem(name: string, value: string) {
      writes.push(name);
      values.set(name, value);
    },
  };
  const plan = planLifeHomeCleaning(scope, inventory, clock);
  assert.ok(plan.ok);
  const input = {
    sceneEpoch: presence.sceneEpoch,
    quote: plan.terms,
    getPresence: () => presence,
  };
  return { inventory, values, writes, lockOrder, locks, storage, input };
}

test("cleaning validates the table object, settled player position and scene epoch", async () => {
  const f = fixture();
  const cases: LifeHomeMealPresence[] = [
    { ...presence, player: { x: 3, y: 5 } },
    { ...presence, navigating: true },
    { ...presence, sceneEpoch: presence.sceneEpoch + 1 },
    { ...presence, target: lifeHome.kitchen },
    { ...presence, objects: [{ ...table, visible: false }] },
    { ...presence, objects: [{ ...table, y: table.y + 0.8 }] },
    { ...presence, objects: [table, table] },
  ];
  for (const view of cases) {
    assert.deepEqual(
      await writeLifeHomeCleaning(
        scope,
        { ...f.input, getPresence: () => view },
        f.storage,
        f.locks,
      ),
      { state: "changed" },
    );
  }
  const offsite = await writeLifeHomeCleaning(
    { ...scope, world: "beijing-market" },
    f.input,
    f.storage,
    f.locks,
  );
  assert.notEqual(offsite.state, "saved");
  assert.deepEqual(f.writes, []);
});

test("same cleaning approval across two tabs advances the clock once and never rewrites the wallet", async () => {
  const f = fixture();
  const oldWallet = f.values.get(walletKey);
  const [first, second] = await Promise.all([
    writeLifeHomeCleaning(scope, f.input, f.storage, f.locks),
    writeLifeHomeCleaning(scope, f.input, f.storage, f.locks),
  ]);
  assert.deepEqual(first, {
    state: "saved",
    clock: { version: 1, elapsedMinutes: 485 },
  });
  assert.deepEqual(second, { state: "changed" });
  assert.deepEqual(f.lockOrder, [clockKey, clockKey, walletKey, walletKey]);
  assert.deepEqual(f.writes, [clockKey]);
  assert.equal(f.values.get(walletKey), oldWallet);
  assert.equal(f.values.get("unrelated-save"), "preserved");
});

test("cleaning checks the live meal journal under lock so a newly served meal is never removed", async () => {
  const f = fixture();
  let inventory = f.inventory;
  const base = inventory.applied.length;
  for (const action of ["prep", "cook", "serve"] as const) {
    const meal = advanceLifeHomeMeal(scope, inventory, {
      action,
      base,
      expectedRevision: inventory.applied.length,
      target: action === "serve" ? lifeHome.table : lifeHome.kitchen,
    });
    assert.ok(meal.ok);
    inventory = meal.state;
  }
  const occupiedWallet = encodeWallet(inventory);
  let unblock = () => {};
  const entered = deferred();
  const held = f.locks.request(walletKey, () => {
    const pending = deferred();
    unblock = pending.resolve;
    entered.resolve();
    return pending.promise;
  });
  await entered.promise;
  const pending = writeLifeHomeCleaning(scope, f.input, f.storage, f.locks);
  f.values.set(walletKey, occupiedWallet);
  unblock();
  await held;
  assert.deepEqual(await pending, { state: "changed" });
  assert.deepEqual(f.writes, []);
  assert.equal(f.values.get(clockKey), encodeClock(480));
  assert.equal(f.values.get(walletKey), occupiedWallet);
});

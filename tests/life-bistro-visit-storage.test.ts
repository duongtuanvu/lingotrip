import assert from "node:assert/strict";
import test from "node:test";
import type { InventoryState } from "../packages/core/inventory.ts";
import {
  lifeBistro,
  lifeBistroWorld,
} from "../packages/core/life-bistro-world.ts";
import { lifeBistroInterior } from "../apps/web/src/life-bistro-interior.ts";
import {
  lifeBistroBill,
  lifeBistroScope as scope,
  lifeBistroVisitStorageKey as bistroKey,
  type LifeBistroVisit,
  type LifeBistroVisitAction,
} from "../apps/web/src/life-bistro-visit.ts";
import {
  writeLifeBistroVisit,
  type LifeBistroTarget,
} from "../apps/web/src/life-bistro-visit-storage.ts";
import { lifeRestaurantDiningStorageKey } from "../apps/web/src/life-restaurant-dining.ts";
import { restaurantMealStorageKey } from "../apps/web/src/restaurant-meal.ts";

const clockKey = "lingotrip:life:clock:v1:china";
const lifeWalletKey = "lingotrip:life:wallet:v1:china";
const untouched = new Map([
  ["lingotrip:life:cafe-visit:v1:china", '{"phase":"bill","v":"cafe"}'],
  ["lingotrip:life:wallet:v1:uk", '{"owner":"london"}'],
  [lifeRestaurantDiningStorageKey, '{"billed":"restaurant Life"}'],
  [restaurantMealStorageKey, '{"billed":"restaurant Travel"}'],
  ["lingotrip:rpg:inventory:beijing:v1", '{"owner":"travel"}'],
  ["lingotrip:life:character:v1:uk", '{"name":"London"}'],
]);
const id = "fedb1234-5678-4aac-abcd-0123456789ab";
const otherId = "fedb1234-5678-4aac-abcd-0123456789ac";
const sceneEpoch = 8;
const layout = lifeBistroInterior(lifeBistroWorld);
function at(target: LifeBistroTarget) {
  const player = layout.navigation?.approaches[target];
  const object = layout.entities.find((entity) => entity.id === target);
  assert.ok(player && object);
  return {
    ...scope,
    active: true,
    layered: true,
    navigating: false,
    sceneEpoch,
    target,
    player,
    object: { id: object.id, x: object.x, y: object.y, visible: true },
  } as const;
}

function fixture(fen = 3000) {
  const inventory: InventoryState = {
    version: 1,
    journey: "beijing",
    openingFen: 0,
    fen,
    applied: ["life-wage-test"],
    wallet: [{ id: "life-wage-test", deltaFen: fen, afterFen: fen }],
    lines: [],
  };
  const records = new Map([
    [
      lifeWalletKey,
      JSON.stringify({ version: 1, destination: "china", inventory }),
    ],
    ...untouched,
    [clockKey, timeAt(18, 0)],
  ]);
  const writes: string[] = [];
  let interrupt = false;
  const storage = {
    getItem: (key: string) => records.get(key) ?? null,
    setItem(key: string, value: string) {
      if (
        interrupt &&
        key === bistroKey &&
        JSON.parse(value).phase === "paid"
      ) {
        interrupt = false;
        throw new Error("Đông Ngõ outcome write interrupted");
      }
      writes.push(key);
      records.set(key, value);
    },
  };
  const queue = new Map<string, Promise<unknown>>();
  const locks = {
    request(key: string, task: (lock: unknown) => unknown) {
      const next = (queue.get(key) ?? Promise.resolve())
        .catch(() => undefined)
        .then(() => task(undefined));
      queue.set(key, next);
      return next;
    },
  } as Pick<LockManager, "request">;
  const write = (
    intent: Parameters<typeof writeLifeBistroVisit>[1],
    presence: Parameters<typeof writeLifeBistroVisit>[4] = () =>
      at(lifeBistro.host),
  ) => writeLifeBistroVisit(scope, intent, storage, locks, presence);
  const open = (newId = id) => write({ kind: "open", sceneEpoch, newId });
  const act = (
    expectedPhase: LifeBistroVisit["phase"],
    action: LifeBistroVisitAction,
    target: LifeBistroTarget,
  ) =>
    write(
      {
        kind: "act",
        sceneEpoch,
        expectedId: id,
        expectedPhase,
        action,
        bistroPreview: true,
      },
      () => at(target),
    );
  async function bill() {
    const opened = await open();
    assert.ok(opened.state === "saved");
    let visit = opened.visit;
    const moves = [
      [{ type: "order", drinkId: "hotBlackTea" }, lifeBistro.host, "ordered"],
      [{ type: "pickup" }, lifeBistro.tray, "picked-up"],
      [{ type: "drink" }, lifeBistro.table, "drunk"],
      [{ type: "request-bill" }, lifeBistro.host, "bill"],
    ] as const;
    for (const [action, target, nextPhase] of moves) {
      const result = await act(visit.phase, action, target);
      assert.ok(result.state === "saved", action.type);
      visit = result.visit;
      assert.equal(visit.phase, nextPhase);
    }
    assert.deepEqual(lifeBistroBill(scope, visit), {
      billId: `bistro-${id}`,
      amountFen: 800,
    });
    return {
      kind: "pay",
      sceneEpoch,
      expectedId: id,
      billId: `bistro-${id}`,
      amountFen: 800,
    } as const;
  }
  const wallet = (): InventoryState =>
    JSON.parse(records.get(lifeWalletKey)!).inventory;
  const assertUntouched = () =>
    assert.deepEqual(
      new Map([...records].filter(([key]) => untouched.has(key))),
      untouched,
    );
  return {
    records,
    writes,
    storage,
    locks,
    wallet,
    assertUntouched,
    write,
    open,
    act,
    bill,
    interrupt: () => {
      interrupt = true;
    },
  };
}

test("Đông Ngõ stage changes require the correct live fixture and refuse a stale scene", async () => {
  const f = fixture();
  const menu = await f.open();
  assert.ok(menu.state === "saved");
  assert.equal(menu.visit.phase, "menu");
  const raw = f.records.get(bistroKey);
  for (const result of [
    await f.act("menu", { type: "pickup" }, lifeBistro.tray),
    await f.act(
      "menu",
      { type: "order", drinkId: "warmSoyMilk" },
      lifeBistro.tray,
    ),
    await f.write(
      {
        kind: "act",
        sceneEpoch,
        expectedId: id,
        expectedPhase: "menu",
        action: { type: "order", drinkId: "warmSoyMilk" },
      },
      () => ({ ...at(lifeBistro.host), sceneEpoch: sceneEpoch + 1 }),
    ),
  ])
    assert.notEqual(result.state, "saved");
  assert.equal(f.records.get(bistroKey), raw);
  assert.deepEqual(f.writes, [bistroKey]);
  assert.equal(f.wallet().fen, 3000);
  f.assertUntouched();
});

test("two tabs can pay the same black tea bill but the Life wallet is debited exactly ¥8", async () => {
  const f = fixture();
  const pay = await f.bill();
  const expectedWrites = f.writes.length;
  assert.notEqual(
    (await f.write(pay, () => at(lifeBistro.table))).state,
    "saved",
  );
  assert.notEqual((await f.write({ ...pay, amountFen: 1 })).state, "saved");
  assert.equal(f.writes.length, expectedWrites);
  assert.equal(f.wallet().fen, 3000);
  const outcomes = await Promise.all([f.write(pay), f.write(pay)]);
  assert.ok(
    outcomes.some(
      (outcome) => outcome.state === "saved" && outcome.visit.phase === "paid",
    ),
  );
  const [{ id: expenseId, deltaFen, afterFen }] = f.wallet().wallet.slice(1);
  assert.equal(expenseId, `life-expense-bistro-${id}`);
  assert.equal(deltaFen, -800);
  assert.equal(afterFen, 2200);
  assert.equal(f.wallet().fen, 2200);
  assert.equal(f.wallet().wallet.length, 2);
  assert.equal(f.writes.filter((key) => key === lifeWalletKey).length, 1);
  f.assertUntouched();
});

test("reload repairs an interrupted paid outcome with the exact existing debit", async () => {
  const f = fixture();
  const pay = await f.bill();
  const due = f.records.get(bistroKey);
  f.interrupt();
  await f.write(pay);
  assert.equal(f.wallet().fen, 2200);
  assert.equal(f.records.get(bistroKey), due);
  const walletAfterDebit = f.records.get(lifeWalletKey);
  const recovered = await f.open(otherId);
  assert.ok(recovered.state === "saved");
  assert.equal(recovered.visit.id, id);
  assert.equal(recovered.visit.phase, "paid");
  assert.equal(f.records.get(lifeWalletKey), walletAfterDebit);
  assert.equal(JSON.parse(f.records.get(bistroKey)!).phase, "paid");
  assert.equal(f.writes.filter((key) => key === lifeWalletKey).length, 1);
  f.assertUntouched();
});

test("insufficient Life funds keep the same bill and preserve every saved byte", async () => {
  const f = fixture(100);
  const pay = await f.bill();
  const before = new Map(f.records);
  const beforeWrites = f.writes.length;
  assert.notEqual((await f.write(pay)).state, "saved");
  assert.deepEqual(f.records, before);
  assert.equal(f.writes.length, beforeWrites);
});

function timeAt(hour: number, minute: number) {
  return JSON.stringify({
    version: 1,
    destination: "china",
    clock: { version: 1, elapsedMinutes: hour * 60 + minute },
  });
}

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

const tea = {
  kind: "act",
  sceneEpoch,
  expectedId: id,
  expectedPhase: "menu",
  bistroPreview: true,
  action: { type: "order", drinkId: "hotBlackTea" },
} as const;

test("hot tea needs opt-in and rechecks the canonical closing time inside the locks", async () => {
  const f = fixture();
  assert.equal((await f.open()).state, "saved");
  f.records.set(clockKey, timeAt(21, 59));
  const menu = f.records.get(bistroKey);
  const wallet = f.records.get(lifeWalletKey);
  assert.deepEqual(await f.write({ ...tea, bistroPreview: false }), {
    state: "closed",
  });
  const entered = deferred();
  const release = deferred();
  const otherTab = f.locks.request(clockKey, () => {
    entered.resolve();
    return release.promise;
  });
  await entered.promise;
  const pending = f.write(tea);
  f.records.set(clockKey, timeAt(22, 0));
  release.resolve();
  await otherTab;
  assert.deepEqual(await pending, { state: "closed" });
  assert.deepEqual(f.writes, [bistroKey]);
  assert.equal(f.records.get(bistroKey), menu);
  assert.equal(f.records.get(lifeWalletKey), wallet);
  assert.equal(f.records.get(clockKey), timeAt(22, 0));
  f.assertUntouched();
});

test("hot tea ordered at 21:59 can still be picked up, drunk and paid after closing without being charged twice", async () => {
  const f = fixture();
  assert.equal((await f.open()).state, "saved");
  f.records.set(clockKey, timeAt(21, 59));
  const ordered = await f.write(tea);
  assert.ok(ordered.state === "saved");
  assert.equal(ordered.visit.phase, "ordered");
  assert.ok("drinkId" in ordered.visit);
  assert.equal(ordered.visit.drinkId, "hotBlackTea");
  f.records.set(clockKey, timeAt(22, 1));
  for (const [from, action, target, to] of [
    ["ordered", { type: "pickup" }, lifeBistro.tray, "picked-up"],
    ["picked-up", { type: "drink" }, lifeBistro.table, "drunk"],
    ["drunk", { type: "request-bill" }, lifeBistro.host, "bill"],
  ] as const) {
    const result = await f.act(from, action, target);
    assert.ok(result.state === "saved", action.type);
    assert.equal(result.visit.phase, to);
  }
  const command = {
    kind: "pay",
    sceneEpoch,
    expectedId: id,
    billId: `bistro-${id}`,
    amountFen: 800,
  } as const;
  const [paid, repeat] = await Promise.all([
    f.write(command),
    f.write(command),
  ]);
  assert.ok(paid.state === "saved");
  assert.equal(paid.visit.phase, "paid");
  assert.deepEqual(repeat, paid);
  assert.deepEqual(f.wallet().wallet.slice(1), [
    { id: `life-expense-bistro-${id}`, deltaFen: -800, afterFen: 2200 },
  ]);
  assert.equal(f.writes.filter((key) => key === lifeWalletKey).length, 1);
  assert.equal(f.records.get(clockKey), timeAt(22, 1));
  f.assertUntouched();
});

test("movement during wallet lock wait cancels confirmation without writing either store", async () => {
  const f = fixture();
  const pay = await f.bill();
  const before = new Map(f.records);
  const entered = deferred();
  const release = deferred();
  const otherTab = f.locks.request(lifeWalletKey, () => {
    entered.resolve();
    return release.promise;
  });
  await entered.promise;
  const observed = deferred();
  let navigating = false;
  const pending = f.write(pay, () => {
    observed.resolve();
    return { ...at(lifeBistro.host), navigating };
  });
  await observed.promise;
  navigating = true;
  release.resolve();
  await otherTab;
  assert.deepEqual(await pending, { state: "changed" });
  assert.deepEqual(f.records, before);
});

test("bistro rejects missing clock, Travel scope, and missing locking support without mutating saved bytes", async () => {
  const f = fixture();
  assert.equal((await f.open()).state, "saved");
  f.records.delete(clockKey);
  const before = new Map(f.records);
  assert.deepEqual(await f.write(tea), { state: "closed" });
  assert.deepEqual(
    await writeLifeBistroVisit(
      { ...scope, mode: "travel" },
      tea,
      f.storage,
      f.locks,
      () => at(lifeBistro.host),
    ),
    { state: "invalid" },
  );
  assert.deepEqual(
    await writeLifeBistroVisit(scope, tea, f.storage, undefined, () =>
      at(lifeBistro.host),
    ),
    { state: "unavailable" },
  );
  assert.deepEqual(f.records, before);
});

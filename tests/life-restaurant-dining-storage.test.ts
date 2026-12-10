import assert from "node:assert/strict";
import test from "node:test";
import type { InventoryState } from "../packages/core/inventory.ts";
import { lifeWorldById } from "../packages/core/life-worlds.ts";
import {
  lifeRestaurantDiningScope as scope,
  lifeRestaurantDiningStorageKey as visitKey,
} from "../apps/web/src/life-restaurant-dining.ts";
import { writeLifeRestaurantDining } from "../apps/web/src/life-restaurant-dining-storage.ts";
import { restaurantInterior } from "../apps/web/src/restaurant-interior.ts";
import {
  restaurantMealBill,
  restaurantMealMenu,
  restaurantMealStorageKey as pilotKey,
  type RestaurantMealAction,
} from "../apps/web/src/restaurant-meal.ts";
import { pilotSeatApproach } from "../apps/web/src/restaurant-seat.ts";

const seatId = "restaurant-seat-1";
const sceneEpoch = 7;
const newId = "fedb1234-5678-4aac-abcd-0123456789ab";
const walletKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const pilotRaw = '{"legacy":"restaurant pilot"}';
const travelRaw = '{"legacy":"travel wallet"}';
const venue = lifeWorldById("china", "restaurant");
assert.ok(venue);
const world = restaurantInterior(venue, true);
const player = pilotSeatApproach(world, seatId);
const chair = world.entities.find(({ id }) => id === seatId);
assert.ok(player && chair);
const presence = {
  ...scope,
  sceneEpoch,
  seatId,
  active: true,
  layered: true,
  seated: true,
  navigating: false,
  player,
  chair: { x: chair.x, y: chair.y, visible: true },
} as const;

function fixture(fen = 5000) {
  const expenseFen = restaurantMealMenu.dumplings.amountFen;
  const inventory: InventoryState = {
    version: 1,
    journey: "beijing",
    openingFen: 0,
    fen,
    applied: ["life-wage-fixture"],
    wallet: [{ id: "life-wage-fixture", deltaFen: fen, afterFen: fen }],
    lines: [],
  };
  const records = new Map([
    [
      walletKey,
      JSON.stringify({ version: 1, destination: "china", inventory }),
    ],
    [pilotKey, pilotRaw],
    [travelKey, travelRaw],
  ]);
  const writes: string[] = [];
  const lockQueue = new Map<string, Promise<unknown>>();
  const locks = {
    request(name: string, callback: (lock: unknown) => unknown) {
      const next = (lockQueue.get(name) ?? Promise.resolve())
        .catch(() => undefined)
        .then(() => callback(undefined));
      lockQueue.set(name, next);
      return next;
    },
  } as Pick<LockManager, "request">;
  let interruptPaidWrite = false;
  const storage = {
    getItem: (key: string) => records.get(key) ?? null,
    setItem(key: string, raw: string) {
      if (
        interruptPaidWrite &&
        key === visitKey &&
        JSON.parse(raw).meal.phase === "paid"
      ) {
        interruptPaidWrite = false;
        throw new Error("Visit write interrupted after wallet debit");
      }
      writes.push(key);
      records.set(key, raw);
    },
  };
  const write = (
    intent: Parameters<typeof writeLifeRestaurantDining>[1],
    getPresence: Parameters<typeof writeLifeRestaurantDining>[4] = () =>
      presence,
  ) => writeLifeRestaurantDining(scope, intent, storage, locks, getPresence);
  const open = () => write({ kind: "open", seatId, sceneEpoch, newId });
  async function bill() {
    let result = await open();
    assert.equal(result.state, "saved");
    const steps = [
      { type: "call-server" },
      { type: "order", dishId: "dumplings" },
      { type: "serve" },
      { type: "eat" },
      { type: "request-bill" },
    ] as const satisfies readonly RestaurantMealAction[];
    for (const action of steps) {
      assert.ok(result.state === "saved");
      result = await write({
        kind: "act",
        seatId,
        sceneEpoch,
        expectedId: newId,
        expectedPhase: result.visit.meal.phase,
        action,
      });
      assert.equal(result.state, "saved", action.type);
    }
    assert.ok(result.state === "saved");
    const bill = restaurantMealBill(result.visit.meal);
    assert.ok(bill);
    assert.equal(bill.amountFen, expenseFen);
    return {
      kind: "pay",
      seatId,
      sceneEpoch,
      expectedId: newId,
      billId: bill.id,
      amountFen: bill.amountFen,
    } as const;
  }
  function readWallet(): InventoryState {
    return JSON.parse(records.get(walletKey)!).inventory;
  }
  function assertLegacyUntouched() {
    assert.equal(records.get(pilotKey), pilotRaw);
    assert.equal(records.get(travelKey), travelRaw);
  }
  return {
    bill,
    expenseFen,
    write,
    open,
    writes,
    records,
    readWallet,
    assertLegacyUntouched,
    interrupt: () => {
      interruptPaidWrite = true;
    },
  };
}

test("two tabs confirm one bill and debit only the Life wallet once", async () => {
  const f = fixture();
  const pay = await f.bill();
  const receipts = await Promise.all([f.write(pay), f.write(pay)]);
  assert.ok(
    receipts.some((r) => r.state === "saved" && r.visit.meal.phase === "paid"),
  );
  assert.equal(f.readWallet().fen, 5000 - f.expenseFen);
  const [expense] = f.readWallet().wallet.slice(1);
  assert.deepEqual(expense, {
    id: `life-expense-dining-${newId}`,
    deltaFen: -f.expenseFen,
    afterFen: 5000 - f.expenseFen,
  });
  assert.equal(f.readWallet().wallet.length, 2);
  assert.equal(f.writes.filter((key) => key === walletKey).length, 1);
  f.assertLegacyUntouched();
});

test("reopen recovers an interrupted paid journal without charging again", async () => {
  const f = fixture();
  const pay = await f.bill();
  const before = f.records.get(visitKey);
  f.interrupt();
  await f.write(pay);
  assert.equal(f.readWallet().fen, 5000 - f.expenseFen);
  assert.equal(f.records.get(visitKey), before);
  const debit = f.records.get(walletKey);
  const recovered = await f.open();
  assert.ok(recovered.state === "saved");
  assert.equal(recovered.visit.meal.phase, "paid");
  assert.equal(recovered.visit.meal.id, newId);
  assert.equal(JSON.parse(f.records.get(visitKey)!).meal.phase, "paid");
  assert.equal(f.records.get(walletKey), debit);
  assert.equal(f.writes.filter((key) => key === walletKey).length, 1);
  f.assertLegacyUntouched();
});

test("a stale ID, wrong amount or changed live seat cannot debit an otherwise valid bill", async () => {
  const f = fixture();
  const pay = await f.bill();
  const baseline = f.records.get(walletKey);
  const count = f.writes.length;
  for (const attempt of [
    f.write({ ...pay, expectedId: "fedb1234-5678-4aac-abcd-0123456789ac" }),
    f.write({ ...pay, amountFen: 1 }),
    f.write(pay, () => ({ ...presence, seatId: "restaurant-seat-2" })),
    f.write(pay, () => ({ ...presence, seated: false })),
    f.write(pay, () => ({ ...presence, player: { x: 0, y: 0 } })),
    f.write(pay, () => ({ ...presence, sceneEpoch: sceneEpoch + 1 })),
  ])
    assert.notEqual((await attempt).state, "saved");
  assert.equal(f.records.get(walletKey), baseline);
  assert.equal(f.writes.length, count);
  f.assertLegacyUntouched();
});

test("an insufficient Life balance leaves the stored bill open and preserves both ledgers", async () => {
  const f = fixture(100);
  const pay = await f.bill();
  const before = new Map(f.records);
  const count = f.writes.length;
  assert.notEqual((await f.write(pay)).state, "saved");
  assert.deepEqual(f.records, before);
  assert.equal(f.writes.length, count);
  f.assertLegacyUntouched();
});

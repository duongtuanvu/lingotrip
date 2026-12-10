import { quoteLifeFoodBasketV4 } from "../packages/core/life-food-basket-v4.ts";
import { readLifeFoodReceiptV4 } from "../packages/core/life-food-purchase-v4.ts";
import assert from "node:assert/strict";
import test from "node:test";
import {
  loadLifeWallet,
  writeLifeWallet,
  type LifeFoodPaymentPresence,
} from "../apps/web/src/life-wallet-storage.ts";
import {
  transactInventory,
  type InventoryState,
} from "../packages/core/inventory.ts";
import { quoteLifeFoodBasket } from "../packages/core/life-food-basket.ts";
import { quoteLifeFoodBasketV2 } from "../packages/core/life-food-basket-v2.ts";
import { quoteLifeFoodBasketV3 } from "../packages/core/life-food-basket-v3.ts";
import { readLifeFoodReceiptV3 } from "../packages/core/life-food-purchase-v3.ts";
import { readLifeFoodReceiptV2 } from "../packages/core/life-food-purchase-v2.ts";

import {
  readLifeFoodReceipt,
  lifeFoodStockId,
} from "../packages/core/life-food-purchase.ts";
import {
  getLifeWaterQuote,
  readLifeWaterReceipt,
} from "../packages/core/life-water-purchase.ts";

const key = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const careerKey = "lingotrip:life:career:v1:china:factory-quality";
const market = { destination: "china", world: "market" } as const;
const convenience = { destination: "china", world: "convenience" } as const;
const initial: LifeFoodPaymentPresence = {
  ...market,
  mode: "life",
  active: true,
  layered: true,
  navigating: false,
  sceneEpoch: 14,
  player: { x: 8.3, y: 8.1 },
  actors: [{ id: "sun", kind: "npc", visible: true, x: 8.3, y: 7.15 }],
};

function balances(fen: number) {
  const empty: InventoryState = {
    version: 1,
    journey: "beijing",
    openingFen: 0,
    fen: 0,
    applied: [],
    wallet: [],
    lines: [],
  };
  const result = transactInventory(empty, {
    type: "credit",
    id: "life-wage-test",
    fen,
  });
  assert.ok(result.ok);
  return result.state;
}

function setup(fen = 1000) {
  const inventory = balances(fen);
  const json = (value: InventoryState) =>
    JSON.stringify({ version: 1, destination: "china", inventory: value });
  const records = new Map([
    [key, json(inventory)],
    [travelKey, "unchanged Travel"],
    [careerKey, "unchanged career"],
  ]);
  const writes: string[] = [];
  const io = {
    getItem: (k: string) => records.get(k) ?? null,
    setItem: (k: string, raw: string) => {
      writes.push(k);
      records.set(k, raw);
    },
  };
  const callbacks: (() => void)[] = [];
  const requests: string[] = [];
  const lock = {
    request: <T>(k: string, callback: () => T | PromiseLike<T>) =>
      new Promise<T>((resolve, reject) => {
        requests.push(k);
        callbacks.push(() => {
          try {
            resolve(callback());
          } catch (error) {
            reject(error);
          }
        });
      }),
  } as Pick<LockManager, "request">;
  const next = () => {
    const run = callbacks.shift();
    assert.ok(run, "a lock callback was actually queued");
    run();
  };
  const order = (quantity: number) => {
    const quote = quoteLifeFoodBasket(initial, inventory.applied.length, [
      { item: "banana", quantity },
    ]);
    assert.ok(quote);
    return quote;
  };
  return { inventory, records, io, writes, lock, requests, next, order, json };
}

test("rapid retry uses the regular wallet lock, one store write and the exact same receipt", async () => {
  const { io, lock, requests, next, order, writes, records } = setup();
  const quote = order(2);
  let reads = 0;
  const action = {
    kind: "purchase-food",
    quote,
    sceneEpoch: initial.sceneEpoch,
    getPresence: () => {
      reads++;
      return initial;
    },
  } as const;
  const first = writeLifeWallet(market, action, io, lock);
  const retry = writeLifeWallet(market, action, io, lock);
  assert.deepEqual(requests, [key, key]);
  assert.deepEqual(writes, []);
  assert.equal(reads, 0, "only read live scene from acquired lock");
  next();
  const purchased = await first;
  assert.equal(purchased.state, "saved");
  assert.equal(reads, 1);
  if (purchased.state !== "saved") return;
  const beforeRetry = records.get(key);
  const receipt = readLifeFoodReceipt(
    initial,
    purchased.inventory,
    quote.orderId,
  );
  assert.ok(receipt);
  assert.equal(receipt.afterFen, 600);
  assert.equal(
    purchased.inventory.wallet.filter(({ id }) => id === quote.orderId).length,
    1,
  );
  assert.equal(
    purchased.inventory.applied.filter((id) => id === lifeFoodStockId).length,
    1,
  );
  next();
  assert.deepEqual(await retry, purchased);
  assert.equal(reads, 2);
  assert.deepEqual(writes, [key]);
  assert.equal(records.get(key), beforeRetry);
  assert.equal(records.get(travelKey), "unchanged Travel");
  assert.equal(records.get(careerKey), "unchanged career");
});

test("queued food checkout requires current exact scene, stationary player, and one actual visible Sun", async () => {
  const { io, lock, next, order, records, writes } = setup();
  const saved = records.get(key);
  const sun = initial.actors[0]!;
  const bad = [
    undefined,
    { ...initial, sceneEpoch: 15 },
    { ...initial, active: false },
    { ...initial, layered: false },
    { ...initial, navigating: true },
    { ...initial, player: { x: 12, y: 8.1 } },
    { ...initial, player: { x: NaN, y: 8.1 } },
    { ...initial, actors: [] },
    { ...initial, actors: [sun, { ...sun, visible: false }] },
    { ...initial, actors: [{ ...sun, visible: false }] },
    { ...initial, actors: [{ ...sun, kind: "object" }] },
    { ...initial, actors: [{ ...sun, x: 13 }] },
    { ...initial, actors: [{ ...sun, y: Infinity }] },
    { ...initial, world: "convenience" },
    { ...initial, mode: "travel" },
    { ...initial, destination: "uk" },
  ] as (LifeFoodPaymentPresence | undefined)[];
  for (const changed of bad) {
    let current: LifeFoodPaymentPresence | undefined = initial;
    const pending = writeLifeWallet(
      market,
      {
        kind: "purchase-food",
        quote: order(2),
        sceneEpoch: initial.sceneEpoch,
        getPresence: () => current,
      },
      io,
      lock,
    );
    current = changed;
    next();
    assert.deepEqual(await pending, { state: "changed" });
  }
  assert.equal(records.get(key), saved);
  assert.deepEqual(writes, []);
});

test("a different cart or existing G09 checkout wins the same lock without overwrites", async () => {
  const { io, lock, next, requests, order, inventory, writes } = setup();
  const water = getLifeWaterQuote({ ...convenience, mode: "life" }, inventory);
  assert.ok(water);
  const queueWater = writeLifeWallet(
    convenience,
    { kind: "purchase-water", quote: water },
    io,
    lock,
  );
  const pay = (quantity: number) =>
    writeLifeWallet(
      market,
      {
        kind: "purchase-food",
        quote: order(quantity),
        sceneEpoch: initial.sceneEpoch,
        getPresence: () => initial,
      },
      io,
      lock,
    );
  const food1 = pay(1);
  const food2 = pay(2);
  assert.deepEqual(requests, [key, key, key]);
  next();
  const won = await queueWater;
  assert.equal(won.state, "saved");
  next();
  next();
  assert.deepEqual(await food1, { state: "changed" });
  assert.deepEqual(await food2, { state: "changed" });
  assert.deepEqual(writes, [key]);
  const current = loadLifeWallet(market, io);
  assert.equal(current.state, "saved");
  if (current.state !== "saved") return;
  assert.equal(current.inventory.fen, 700);
  assert.equal(current.inventory.applied.includes(lifeFoodStockId), false);
  assert.equal(
    readLifeWaterReceipt(
      { ...convenience, mode: "life" },
      current.inventory,
      water.orderId,
    )?.afterFen,
    700,
  );
});

test("balance rejection, missing lock, damaged save, or duplicate lacking receipt never writes", async () => {
  const { io, lock, next, inventory, order, writes, records, json } =
    setup(399);
  const action = {
    kind: "purchase-food",
    quote: order(2),
    sceneEpoch: initial.sceneEpoch,
    getPresence: () => initial,
  } as const;
  assert.deepEqual(await writeLifeWallet(market, action, io, undefined), {
    state: "unavailable",
  });
  assert.deepEqual(await writeLifeWallet(convenience, action, io, lock), {
    state: "invalid",
  });
  const pay = async () => {
    const pending = writeLifeWallet(market, action, io, lock);
    next();
    return await pending;
  };
  assert.deepEqual(await pay(), { state: "rejected", reason: "balance" });
  records.set(key, "{bad");
  assert.deepEqual(await pay(), { state: "invalid" });
  const fake = transactInventory(inventory, {
    type: "debit",
    id: action.quote.orderId,
    fen: 1,
  });
  assert.ok(fake.ok);
  records.set(key, json(fake.state));
  assert.deepEqual(await pay(), { state: "rejected", reason: "duplicate" });
  assert.equal(records.get(key), json(fake.state));
  assert.deepEqual(writes, []);
});

test("mixed checkout shares the lock with G09 and persists only one exact debit on retry", async () => {
  const { io, lock, next, requests, inventory, writes, records } = setup(1200);
  const waterScope = { ...convenience, mode: "life" };
  const water = getLifeWaterQuote(waterScope, inventory);
  assert.ok(water);
  const foods = [
    { item: "rice", quantity: 5 },
    { item: "tomato", quantity: 2 },
  ];
  const prepare = (revision: number) => {
    const quote = quoteLifeFoodBasketV2(initial, revision, foods);
    assert.ok(quote);
    return {
      kind: "purchase-food",
      quote,
      sceneEpoch: initial.sceneEpoch,
      getPresence: () => initial,
    } as const;
  };
  const waterPending = writeLifeWallet(
    convenience,
    { kind: "purchase-water", quote: water },
    io,
    lock,
  );
  const stale = writeLifeWallet(
    market,
    prepare(inventory.applied.length),
    io,
    lock,
  );
  next();
  const first = await waterPending;
  assert.equal(first.state, "saved");
  next();
  assert.deepEqual(await stale, { state: "changed" });
  assert.deepEqual(writes, [key]);
  if (first.state !== "saved") return;

  const approved = prepare(first.revision);
  const mixed = writeLifeWallet(market, approved, io, lock);
  const retry = writeLifeWallet(market, approved, io, lock);
  assert.deepEqual(requests, [key, key, key, key]);
  next();
  const paid = await mixed;
  assert.equal(paid.state, "saved");
  next();
  assert.deepEqual(await retry, paid);
  if (paid.state !== "saved") return;
  assert.deepEqual(writes, [key, key]);
  assert.equal(
    readLifeWaterReceipt(waterScope, paid.inventory, water.orderId)?.afterFen,
    900,
  );
  assert.equal(
    readLifeFoodReceiptV2(initial, paid.inventory, approved.quote.orderId)
      ?.afterFen,
    200,
  );
  assert.deepEqual(
    paid.inventory.wallet.filter((row) => row.id.startsWith("j01-food-v2-")),
    [{ id: approved.quote.orderId, deltaFen: -700, afterFen: 200 }],
  );
  assert.equal(records.get(travelKey), "unchanged Travel");
  assert.equal(records.get(careerKey), "unchanged career");
});

test("a v3 garlic basket uses the Life writer lock and a replay is read-only", async () => {
  const { inventory, io, lock, next, requests, writes, records } = setup(640);
  const quote = quoteLifeFoodBasketV3(initial, inventory.applied.length, [
    { item: "rice", quantity: 5 },
    { item: "garlic", quantity: 2 },
  ]);
  assert.ok(quote);
  const approved = {
    kind: "purchase-food",
    quote,
    sceneEpoch: initial.sceneEpoch,
    getPresence: () => initial,
  } as const;
  const purchase = writeLifeWallet(market, approved, io, lock);
  const duplicate = writeLifeWallet(market, approved, io, lock);
  assert.deepEqual(requests, [key, key]);
  assert.deepEqual(writes, []);
  next();
  const paid = await purchase;
  next();
  assert.deepEqual(await duplicate, paid);
  assert.equal(paid.state, "saved");
  if (paid.state !== "saved") return;
  assert.deepEqual(writes, [key]);
  assert.equal(
    readLifeFoodReceiptV3(initial, paid.inventory, quote.orderId)?.afterFen,
    0,
  );
  assert.deepEqual(paid.inventory.wallet.at(-1), {
    id: quote.orderId,
    deltaFen: -640,
    afterFen: 0,
  });
  assert.deepEqual(
    paid.inventory.lines.filter(({ owner }) => owner === "player"),
    [
      { kind: "stack", item: "rice", owner: "player", count: 5 },
      { kind: "stack", item: "garlic", owner: "player", count: 2 },
    ],
  );
  assert.equal(records.get(travelKey), "unchanged Travel");
  assert.equal(records.get(careerKey), "unchanged career");
});

test("v4 retry shares the wallet write and reports the historical fresh basket receipt", async () => {
  const { inventory, io, lock, next, requests, writes } = setup(1600);
  const quote = quoteLifeFoodBasketV4(initial, inventory.applied.length, [
    { item: "egg", quantity: 2 },
    { item: "chicken-pack", quantity: 1 },
  ]);
  assert.ok(quote);
  const approved = {
    kind: "purchase-food",
    quote,
    sceneEpoch: initial.sceneEpoch,
    getPresence: () => initial,
  } as const;
  const purchase = writeLifeWallet(market, approved, io, lock);
  const duplicate = writeLifeWallet(market, approved, io, lock);
  assert.deepEqual(requests, [key, key]);
  next();
  const paid = await purchase;
  next();
  assert.deepEqual(await duplicate, paid);
  assert.equal(paid.state, "saved");
  if (paid.state !== "saved") return;
  assert.deepEqual(writes, [key]);
  assert.deepEqual(
    readLifeFoodReceiptV4(initial, paid.inventory, quote.orderId),
    { ...quote, afterFen: 200 },
  );
  assert.deepEqual(paid.inventory.wallet.at(-1), {
    id: quote.orderId,
    deltaFen: -1400,
    afterFen: 200,
  });
});

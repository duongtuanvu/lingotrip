import assert from "node:assert/strict";
import test from "node:test";
import {
  loadLifeWallet,
  writeLifeHomeMeal,
  writeLifeSavings,
  writeLifeWallet,
  type LifeSavingsPresence,
} from "../apps/web/src/life-wallet-storage.ts";
import { lifeHome } from "../packages/core/life-worlds.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  quoteLifeSavings,
  readLifeSavings,
  type LifeSavingsAction,
} from "../packages/core/life-savings.ts";
import type { InventoryState } from "../packages/core/inventory.ts";

const scope = {
  mode: "life",
  destination: "china",
  world: lifeHome.world,
  preview: true,
} as const;
const live: LifeSavingsPresence = {
  ...scope,
  active: true,
  visible: true,
  walletOpen: true,
  navigating: false,
  sceneEpoch: 14,
};
const walletKey = "lingotrip:life:wallet:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const londonKey = "lingotrip:life:wallet:v1:uk";
const startMinutes = 480;
const clock = (minutes: number) =>
  JSON.stringify({
    version: 1,
    destination: "china",
    clock: createLifeClock(minutes),
  });
const wallet = (inventory: InventoryState) =>
  JSON.stringify({ version: 1, destination: "china", inventory });
const lease = "life-expense-apartment-lease-d1";
function initial(): InventoryState {
  return {
    version: 1,
    journey: "beijing",
    openingFen: 0,
    fen: 6500,
    applied: ["life-wage-test", lease],
    wallet: [
      { id: "life-wage-test", deltaFen: 10000, afterFen: 10000 },
      { id: lease, deltaFen: -3500, afterFen: 6500 },
    ],
    lines: [
      { kind: "stack", item: "tomato", owner: "player", count: 2 },
      { kind: "stack", item: "egg", owner: "player", count: 2 },
    ],
  };
}

function fixture(inventory = initial()) {
  const records = new Map([
    [walletKey, wallet(inventory)],
    [clockKey, clock(startMinutes)],
    [travelKey, "untouched-travel"],
    [londonKey, "untouched-london"],
  ]);
  const writes: string[] = [];
  const lockOrder: string[] = [];
  const io = {
    getItem: (key: string) => records.get(key) ?? null,
    setItem: (key: string, value: string) => {
      writes.push(key);
      records.set(key, value);
    },
  };
  const tails = new Map<string, Promise<unknown>>();
  const locks = {
    request(key: string, callback: (value: unknown) => unknown) {
      lockOrder.push(key);
      const result = (tails.get(key) ?? Promise.resolve())
        .catch(() => undefined)
        .then(() => callback(undefined));
      tails.set(key, result);
      return result;
    },
  } as Pick<LockManager, "request">;
  const quote = (
    action: LifeSavingsAction = { type: "deposit" },
    minutes = startMinutes,
  ) => {
    const current = loadLifeWallet(scope, io);
    assert.equal(current.state, "saved");
    const priced = quoteLifeSavings(
      current.inventory,
      createLifeClock(minutes),
      action,
    );
    assert.ok(priced.ok);
    return priced.quote;
  };
  return { records, writes, lockOrder, io, locks, quote };
}

test("two tabs serialize one 5 CNY deposit and one return in the existing wallet", async () => {
  const f = fixture();
  const tx = {
    quote: f.quote(),
    sceneEpoch: live.sceneEpoch,
    getPresence: () => live,
  };
  const events = await Promise.all([
    writeLifeSavings(scope, tx, f.io, f.locks),
    writeLifeSavings(scope, tx, f.io, f.locks),
  ]);
  assert.deepEqual(
    events.map(({ state }) => state),
    ["saved", "changed"],
  );
  assert.deepEqual(f.lockOrder, [clockKey, clockKey, walletKey, walletKey]);
  assert.deepEqual(f.writes, [walletKey]);
  assert.equal(events[0].state, "saved");
  assert.deepEqual(readLifeSavings(events[0].inventory, createLifeClock(480)), {
    state: "ready",
    week: 1,
    spendableFen: 6000,
    savingsFen: 500,
    depositedThisWeek: true,
    openWeeks: [1],
  });
  const result = await writeLifeSavings(
    scope,
    { ...tx, quote: f.quote({ type: "return", originWeek: 1 }) },
    f.io,
    f.locks,
  );
  assert.equal(result.state, "saved");
  assert.equal(result.inventory.fen, initial().fen);
  assert.deepEqual(result.inventory.lines, initial().lines);
  assert.deepEqual(f.writes, [walletKey, walletKey]);
  assert.equal(f.records.get(clockKey), clock(startMinutes));
  assert.equal(f.records.get(travelKey), "untouched-travel");
  assert.equal(f.records.get(londonKey), "untouched-london");
});

test("fresh foreground and exact week are checked again under both canonical locks", async () => {
  for (const invalidator of [
    "week",
    "hidden",
    "route",
    "epoch",
    "navigation",
  ] as const) {
    const f = fixture();
    let presence = live;
    let entered!: () => void;
    let release!: () => void;
    const barrier = new Promise<void>((resolve) => (entered = resolve));
    const hold = f.locks.request(
      walletKey,
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
          entered();
        }),
    );
    await barrier;
    const pending = writeLifeSavings(
      scope,
      {
        quote: f.quote(),
        sceneEpoch: live.sceneEpoch,
        getPresence: () => presence,
      },
      f.io,
      f.locks,
    );
    if (invalidator === "week") f.records.set(clockKey, clock(7 * 1440));
    if (invalidator === "hidden") presence = { ...live, visible: false };
    if (invalidator === "route") presence = { ...live, world: "market" };
    if (invalidator === "epoch") presence = { ...live, sceneEpoch: 15 };
    if (invalidator === "navigation") presence = { ...live, navigating: true };
    release();
    await hold;
    assert.deepEqual(await pending, { state: "changed" });
    assert.deepEqual(f.lockOrder, [walletKey, clockKey, walletKey]);
    assert.deepEqual(f.writes, []);
  }
});

test("a reserved savings ID cannot be authored as an ordinary wage or expense", async () => {
  const f = fixture();
  for (const entry of [
    { kind: "wage", shiftId: "life-savings-return-w1", amountFen: 500 },
    { kind: "expense", expenseId: "savings-deposit-w1", amountFen: 500 },
  ] as const) {
    const result = await writeLifeWallet(
      scope,
      { kind: "transact", expectedRevision: 2, entry },
      f.io,
      f.locks,
    );
    assert.deepEqual(result, { state: "invalid" });
  }
  assert.deepEqual(f.writes, []);
});

test("savings does not consume the final journal slots reserved for an active home meal", async () => {
  const inventory = initial();
  while (inventory.applied.length < 4091)
    inventory.applied.push(`fixture-prior-${inventory.applied.length}`);
  const f = fixture(inventory);
  const started = await writeLifeHomeMeal(
    scope,
    {
      action: "prep",
      target: lifeHome.kitchen,
      base: 4091,
      expectedRevision: 4091,
      expectedLeaseId: lease,
      sceneEpoch: live.sceneEpoch,
      getPresence: () => ({
        ...live,
        world: lifeHome.world,
        layered: true,
        target: lifeHome.kitchen,
        player: { x: 7.1, y: 1.68 },
        objects: [
          {
            id: lifeHome.kitchen,
            kind: "object",
            visible: true,
            x: 7.1,
            y: 0.73,
          },
        ],
      }),
    },
    f.io,
    f.locks,
  );
  assert.equal(started.state, "saved");
  const result = await writeLifeSavings(
    scope,
    { quote: f.quote(), sceneEpoch: live.sceneEpoch, getPresence: () => live },
    f.io,
    f.locks,
  );
  assert.deepEqual(result, { state: "rejected", reason: "capacity" });
  assert.deepEqual(f.writes, [walletKey]);
});

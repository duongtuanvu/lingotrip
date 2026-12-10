import assert from "node:assert/strict";
import test from "node:test";
import {
  writeLifeHomeSofaRepair,
  type LifeHomeMealPresence,
} from "../apps/web/src/life-wallet-storage.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import {
  homeSofaRepair,
  planHomeSofaRepair,
} from "../packages/core/life-home-sofa-repair.ts";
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
const sofa = {
  id: homeSofaRepair.target,
  kind: "object",
  visible: true,
  x: 7.21,
  y: 4.5,
} as const;
const presence = {
  ...scope,
  active: true,
  layered: true,
  navigating: false,
  sceneEpoch: 3,
  target: homeSofaRepair.target,
  player: { x: 7.21, y: 3.55 },
  objects: [sofa],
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
  const quote = planHomeSofaRepair(scope, inventory, clock);
  assert.ok(quote);
  const input = {
    sceneEpoch: presence.sceneEpoch,
    quote,
    getPresence: () => presence,
  };
  return { inventory, values, writes, lockOrder, locks, storage, input };
}

test("sofa repair requires a still-current approach to the real sofa", async () => {
  const f = fixture();
  const cases: LifeHomeMealPresence[] = [
    { ...presence, player: { x: 3, y: 5 } },
    { ...presence, navigating: true },
    { ...presence, active: false },
    { ...presence, sceneEpoch: presence.sceneEpoch + 1 },
    { ...presence, target: lifeHome.table },
    { ...presence, objects: [{ ...sofa, visible: false }] },
    { ...presence, objects: [{ ...sofa, y: sofa.y + 0.8 }] },
    { ...presence, objects: [sofa, sofa] },
  ];
  for (const view of cases) {
    const result = await writeLifeHomeSofaRepair(
      scope,
      { ...f.input, getPresence: () => view },
      f.storage,
      f.locks,
    );
    assert.deepEqual(result, { state: "changed" });
  }
  assert.deepEqual(f.writes, []);
});

test("two tabs add one repair marker and keep wallet amounts, clock and other saves intact", async () => {
  const f = fixture();
  const meal = advanceLifeHomeMeal(scope, f.inventory, {
    action: "prep",
    base: 2,
    expectedRevision: 2,
    target: lifeHome.kitchen,
  });
  assert.ok(meal.ok);
  f.values.set(walletKey, encodeWallet(meal.state));
  const quote = planHomeSofaRepair(scope, meal.state, clock);
  assert.ok(quote);
  const input = { ...f.input, quote };
  const [first, replay] = await Promise.all([
    writeLifeHomeSofaRepair(scope, input, f.storage, f.locks),
    writeLifeHomeSofaRepair(scope, input, f.storage, f.locks),
  ]);
  assert.equal(first.state, "saved");
  assert.deepEqual(replay, first);
  assert.deepEqual(f.lockOrder, [clockKey, clockKey, walletKey, walletKey]);
  assert.deepEqual(f.writes, [walletKey]);
  assert.equal(
    f.values.get(walletKey),
    encodeWallet({
      ...meal.state,
      applied: [...meal.state.applied, homeSofaRepair.id],
    }),
  );
  assert.equal(f.values.get(clockKey), encodeClock(480));
  assert.equal(f.values.get("unrelated-save"), "preserved");
});

test("repair rechecks a stale wallet quote and a lease that expires while locked", async () => {
  const f = fixture();
  f.values.set(
    walletKey,
    encodeWallet({
      ...f.inventory,
      applied: [...f.inventory.applied, "other-change"],
    }),
  );
  assert.deepEqual(
    await writeLifeHomeSofaRepair(scope, f.input, f.storage, f.locks),
    {
      state: "changed",
    },
  );
  f.values.set(walletKey, encodeWallet(f.inventory));
  const entered = deferred();
  const release = deferred();
  const waiting = f.locks.request(walletKey, () => {
    entered.resolve();
    return release.promise;
  });
  await entered.promise;
  const pending = writeLifeHomeSofaRepair(scope, f.input, f.storage, f.locks);
  f.values.set(clockKey, encodeClock(14 * 1440 + 720));
  release.resolve();
  await waiting;
  assert.deepEqual(await pending, { state: "changed" });
  assert.deepEqual(f.writes, []);
  assert.equal(f.values.get(walletKey), encodeWallet(f.inventory));
});

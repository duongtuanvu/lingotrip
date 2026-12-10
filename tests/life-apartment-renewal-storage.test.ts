import assert from "node:assert/strict";
import test from "node:test";
import {
  writeLifeApartmentRenewal,
  writeLifeHomeMeal,
  type LifeApartmentRenewalPresence,
} from "../apps/web/src/life-wallet-storage.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import { readApartmentLease } from "../packages/core/life-apartment-lease.ts";
import { quoteApartmentRenewal } from "../packages/core/life-apartment-renewal.ts";
import { lifeHome } from "../packages/core/life-worlds.ts";
import type { InventoryState } from "../packages/core/inventory.ts";

const scope = {
  mode: "life",
  destination: "china",
  world: lifeHome.world,
  preview: true,
} as const;
const walletKey = "lingotrip:life:wallet:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const londonKey = "lingotrip:life:wallet:v1:uk";
const originalLease = "life-expense-apartment-lease-d1";
const elapsed = 12 * 1440 + 720;
const checkout = 14 * 1440 + 720;
const live: LifeApartmentRenewalPresence = {
  ...scope,
  visible: true,
  active: true,
  layered: true,
  navigating: false,
  sceneEpoch: 14,
  target: lifeHome.leaseDesk,
  player: { x: 2.56, y: 6.42 },
  objects: [
    { id: lifeHome.leaseDesk, kind: "object", visible: true, x: 1.61, y: 6.42 },
  ],
};

function snapshot(): InventoryState {
  return {
    version: 1,
    journey: "beijing",
    openingFen: 0,
    fen: 6500,
    applied: ["life-wage-test", originalLease],
    wallet: [
      { id: "life-wage-test", deltaFen: 10000, afterFen: 10000 },
      { id: originalLease, deltaFen: -3500, afterFen: 6500 },
    ],
    lines: [
      { kind: "stack", item: "tomato", owner: "player", count: 2 },
      { kind: "stack", item: "egg", owner: "player", count: 2 },
    ],
  };
}
const clock = (minutes: number) =>
  JSON.stringify({
    version: 1,
    destination: "china",
    clock: createLifeClock(minutes),
  });
const wallet = (inventory: InventoryState) =>
  JSON.stringify({ version: 1, destination: "china", inventory });

function fixture(inventory = snapshot()) {
  const records = new Map([
    [walletKey, wallet(inventory)],
    [clockKey, clock(elapsed)],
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
  const quote = quoteApartmentRenewal(
    scope,
    inventory,
    createLifeClock(elapsed),
  );
  assert.ok(quote);
  return { records, writes, lockOrder, io, locks, quote };
}

test("two tabs deduct rent exactly once without shortening the original lease", async () => {
  const f = fixture();
  const intent = {
    quote: f.quote,
    sceneEpoch: live.sceneEpoch,
    getPresence: () => live,
  };
  const [first, retry] = await Promise.all([
    writeLifeApartmentRenewal(scope, intent, f.io, f.locks),
    writeLifeApartmentRenewal(scope, intent, f.io, f.locks),
  ]);
  assert.equal(first.state, "saved");
  assert.deepEqual(retry, { state: "rejected", reason: "duplicate" });
  assert.deepEqual(f.lockOrder, [clockKey, clockKey, walletKey, walletKey]);
  assert.deepEqual(f.writes, [walletKey]);
  assert.equal(first.inventory.fen, 3000);
  assert.deepEqual(first.inventory.wallet.slice(0, 2), snapshot().wallet);
  assert.deepEqual(first.inventory.lines, snapshot().lines);
  assert.equal(
    readApartmentLease(scope, first.inventory, createLifeClock(checkout - 1))
      ?.id,
    originalLease,
  );
  assert.equal(
    readApartmentLease(scope, first.inventory, createLifeClock(checkout))?.id,
    f.quote.id,
  );
  assert.equal(f.records.get(clockKey), clock(elapsed));
  assert.equal(f.records.get(travelKey), "untouched-travel");
  assert.equal(f.records.get(londonKey), "untouched-london");
});

test("queued approval rejects changed minute, ledger, fixture and foreground", async () => {
  for (const action of ["minute", "wallet", "fixture", "foreground"] as const) {
    const f = fixture();
    let presence = live;
    let entered!: () => void;
    let release!: () => void;
    const barrier = new Promise<void>((resolve) => (entered = resolve));
    const held = f.locks.request(
      walletKey,
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
          entered();
        }),
    );
    await barrier;
    const pending = writeLifeApartmentRenewal(
      scope,
      {
        quote: f.quote,
        sceneEpoch: live.sceneEpoch,
        getPresence: () => presence,
      },
      f.io,
      f.locks,
    );
    if (action === "minute") f.records.set(clockKey, clock(elapsed + 1));
    if (action === "wallet") {
      const newer = snapshot();
      newer.applied.push("life-wage-other");
      newer.wallet.push({
        id: "life-wage-other",
        deltaFen: 500,
        afterFen: 7000,
      });
      newer.fen = 7000;
      f.records.set(walletKey, wallet(newer));
    }
    if (action === "fixture") presence = { ...live, objects: [] };
    if (action === "foreground") presence = { ...live, visible: false };
    release();
    await held;
    assert.deepEqual(await pending, { state: "changed" });
    assert.deepEqual(f.writes, []);
  }
});

test("renewing does not consume canonical slots reserved for a started home meal", async () => {
  const inventory = snapshot();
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
      expectedLeaseId: originalLease,
      sceneEpoch: live.sceneEpoch,
      getPresence: () => ({
        ...live,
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
  const fresh = quoteApartmentRenewal(
    scope,
    started.inventory,
    createLifeClock(elapsed),
  );
  assert.ok(fresh);
  const result = await writeLifeApartmentRenewal(
    scope,
    { quote: fresh, sceneEpoch: live.sceneEpoch, getPresence: () => live },
    f.io,
    f.locks,
  );
  assert.deepEqual(result, { state: "rejected", reason: "capacity" });
  assert.deepEqual(f.writes, [walletKey]);
});

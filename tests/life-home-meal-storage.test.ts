import assert from "node:assert/strict";
import test from "node:test";
import {
  loadLifeWallet,
  writeLifeHomeMeal,
  writeLifeHomeOutfit,
  writeLifeHomeCare,
  writeLifeHomeLaundry,
  writeLifeHomePlant,
  writeLifeWallet,
  type LifeHomeMealPresence,
} from "../apps/web/src/life-wallet-storage.ts";
import { readLifeHomeMeal } from "../packages/core/life-home-meal.ts";
import { lifeHome } from "../packages/core/life-worlds.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import { readApartmentLease } from "../packages/core/life-apartment-lease.ts";

const scope = {
  mode: "life",
  destination: "china",
  world: lifeHome.world,
} as const;
const walletKey = "lingotrip:life:wallet:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const lease = "life-expense-apartment-lease-d1";
const time = (elapsedMinutes: number) =>
  JSON.stringify({
    version: 1,
    destination: "china",
    clock: { version: 1, elapsedMinutes },
  });
const wallet = (inventory: InventoryState) =>
  JSON.stringify({ version: 1, destination: "china", inventory });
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
const live = {
  ...scope,
  active: true,
  layered: true,
  navigating: false,
  sceneEpoch: 4,
  target: lifeHome.kitchen,
  player: { x: 7.1, y: 1.68 },
  objects: [
    { id: lifeHome.kitchen, kind: "object", visible: true, x: 7.1, y: 0.73 },
  ],
} as const satisfies LifeHomeMealPresence;
type Request = Parameters<typeof writeLifeHomeMeal>[1];

function fixture(state = initial()) {
  const records = new Map([
    [walletKey, wallet(state)],
    [clockKey, time(480)],
    [travelKey, "Do not touch"],
  ]);
  const writes: string[] = [];
  const order: string[] = [];
  const storage = {
    getItem: (key: string) => records.get(key) ?? null,
    setItem: (key: string, value: string) => {
      writes.push(key);
      records.set(key, value);
    },
  };
  type Callback = (value: unknown) => unknown;
  const tails = new Map<string, Promise<unknown>>();
  const locks = {
    request(key: string, callback: Callback) {
      order.push(key);
      const result = (tails.get(key) ?? Promise.resolve())
        .catch(() => undefined)
        .then(() => callback(undefined));
      tails.set(key, result);
      return result;
    },
  } as Pick<LockManager, "request">;
  const req = (
    action: Request["action"] = "prep",
    revision = state.applied.length,
    overrides: Partial<Request> = {},
  ): Request => ({
    action,
    target: lifeHome.kitchen,
    base: state.applied.length,
    expectedRevision: revision,
    expectedLeaseId: lease,
    sceneEpoch: 4,
    getPresence: () => live,
    ...overrides,
  });
  return { records, writes, order, storage, locks, req };
}

test("two tabs take clock before wallet and consume the same approved ingredients only once", async () => {
  const f = fixture();
  const prep = await writeLifeHomeMeal(scope, f.req(), f.storage, f.locks);
  assert.equal(prep.state, "saved");
  const cook = f.req("cook", 3);
  const [first, replay] = await Promise.all([
    writeLifeHomeMeal(scope, cook, f.storage, f.locks),
    writeLifeHomeMeal(scope, cook, f.storage, f.locks),
  ]);
  assert.equal(first.state, "saved");
  assert.deepEqual(first, replay);
  assert.deepEqual(f.writes, [walletKey, walletKey]);
  assert.deepEqual(f.order, [
    clockKey,
    walletKey,
    clockKey,
    clockKey,
    walletKey,
    walletKey,
  ]);
  const read = loadLifeWallet(scope, f.storage);
  assert.equal(read.state, "saved");
  if (read.state !== "saved") return;
  assert.equal(read.inventory.fen, 6500);
  assert.deepEqual(read.inventory.lines, []);
  assert.equal(
    readLifeHomeMeal(scope, read.inventory)?.current?.stage,
    "cooked",
  );
  assert.equal(f.records.get(travelKey), "Do not touch");
  assert.equal(f.records.get(clockKey), time(480));
});

test("stale scene, absent clock and lease expiry queued behind wallet never write", async () => {
  const f = fixture();
  const originally = await loadLifeWallet(scope, f.storage);
  if (originally.state !== "saved") throw new Error("fixture");
  assert.equal(
    readApartmentLease(scope, originally.inventory, {
      version: 1,
      elapsedMinutes: 480,
    })?.id,
    lease,
  );
  const baseline = f.records.get(walletKey);
  assert.deepEqual(
    await writeLifeHomeMeal(
      scope,
      f.req("prep", 2, { getPresence: () => ({ ...live, sceneEpoch: 5 }) }),
      f.storage,
      f.locks,
    ),
    { state: "changed" },
  );
  f.records.delete(clockKey);
  assert.deepEqual(
    await writeLifeHomeMeal(scope, f.req(), f.storage, f.locks),
    { state: "changed" },
  );
  f.records.set(clockKey, time(480));
  let release: () => void = () => {
    throw new Error("not queued");
  };
  let entered: () => void;
  const barrier = new Promise<void>((resolve) => {
    entered = resolve;
  });
  const hold = f.locks.request(
    walletKey,
    () =>
      new Promise<void>((resolve) => {
        release = resolve;
        entered();
      }),
  );
  await barrier;
  const pending = writeLifeHomeMeal(scope, f.req(), f.storage, f.locks);
  f.records.set(clockKey, time(14 * 1440 + 720));
  release();
  await hold;
  assert.deepEqual(await pending, { state: "changed" });
  assert.deepEqual(f.writes, []);
  assert.equal(f.records.get(walletKey), baseline);
});

test("regular wallet writes cannot take the last slots needed to finish a meal", async () => {
  const state = initial();
  while (state.applied.length < 4091)
    state.applied.push(`fixture-prior-${state.applied.length}`);
  const f = fixture(state);
  const started = await writeLifeHomeMeal(scope, f.req(), f.storage, f.locks);
  assert.equal(started.state, "saved");
  const before = f.records.get(walletKey);
  const other = await writeLifeWallet(
    scope,
    {
      kind: "transact",
      expectedRevision: 4092,
      entry: { kind: "wage", shiftId: "late", amountFen: 100 },
    },
    f.storage,
    f.locks,
  );
  assert.deepEqual(other, { state: "rejected", reason: "capacity" });
  assert.equal(f.records.get(walletKey), before);
  assert.deepEqual(f.writes, [walletKey]);
});

test("wardrobe rechecks lease and actual fixture inside clock-wallet-character locks", async () => {
  const f = fixture();
  const homeCharacter = "lingotrip:life:character:v1:china";
  const beforeProfile = {
    version: 1,
    revision: 1,
    character: {
      name: "An",
      look: "traveler-male",
      destination: "china",
      role: "office",
      beginning: "settling",
      goal: "career",
      outfit: "casual",
    },
  };
  f.records.set(homeCharacter, JSON.stringify(beforeProfile));
  const beforeWallet = f.records.get(walletKey);
  const ward = {
    ...live,
    target: lifeHome.wardrobe,
    player: { x: 4.26, y: 2.48 },
    objects: [
      {
        id: lifeHome.wardrobe,
        kind: "object",
        visible: true,
        x: 4.26,
        y: 0.86,
      },
    ],
  } as const satisfies LifeHomeMealPresence;
  const base = {
    outfit: "office",
    expectedLeaseId: lease,
    expectedRevision: 1,
    sceneEpoch: live.sceneEpoch,
  };
  assert.deepEqual(
    await writeLifeHomeOutfit(
      scope,
      {
        ...base,
        getPresence: () => ({ ...ward, player: { x: 7.1, y: 1.68 } }),
      },
      f.storage,
      f.locks,
    ),
    { state: "changed" },
  );
  f.records.set(clockKey, time(14 * 1440 + 720));
  assert.deepEqual(
    await writeLifeHomeOutfit(
      scope,
      { ...base, getPresence: () => ward },
      f.storage,
      f.locks,
    ),
    { state: "changed" },
  );
  assert.deepEqual(f.writes, []);
  f.records.set(clockKey, time(480));
  const saved = await writeLifeHomeOutfit(
    scope,
    { ...base, getPresence: () => ward },
    f.storage,
    f.locks,
  );
  assert.deepEqual(saved, {
    state: "saved",
    value: {
      ...beforeProfile,
      revision: 2,
      character: { ...beforeProfile.character, outfit: "office" },
    },
  });
  assert.deepEqual(f.writes, [homeCharacter]);
  assert.deepEqual(f.order, [
    clockKey,
    walletKey,
    homeCharacter,
    clockKey,
    walletKey,
    homeCharacter,
    clockKey,
    walletKey,
    homeCharacter,
  ]);
  assert.equal(f.records.get(walletKey), beforeWallet);
});

test("only one duplicate request advances the clock under lock at the private care door", async () => {
  const f = fixture();
  const beforeWallet = f.records.get(walletKey);
  const care = {
    ...live,
    target: lifeHome.careDoor,
    player: { x: 1.45, y: 4.45 },
    objects: [
      {
        id: lifeHome.careDoor,
        kind: "object",
        visible: true,
        x: 0.62,
        y: 4.45,
      },
    ],
  } as const satisfies LifeHomeMealPresence;
  const quote = {
    action: "shower",
    leaseId: lease,
    before: 480,
    after: 495,
  } as const;
  const command = {
    quote,
    sceneEpoch: live.sceneEpoch,
    getPresence: () => care,
  };
  const wrong = await writeLifeHomeCare(
    scope,
    {
      ...command,
      getPresence: () => ({ ...care, player: { x: 4.5, y: 6.4 } }),
    },
    f.storage,
    f.locks,
  );
  assert.deepEqual(wrong, { state: "changed" });
  assert.deepEqual(f.writes, []);
  const [one, again] = await Promise.all([
    writeLifeHomeCare(scope, command, f.storage, f.locks),
    writeLifeHomeCare(scope, command, f.storage, f.locks),
  ]);
  assert.deepEqual(one, {
    state: "saved",
    clock: { version: 1, elapsedMinutes: 495 },
  });
  assert.deepEqual(again, { state: "changed" });
  assert.deepEqual(f.writes, [clockKey]);
  assert.equal(f.records.get(walletKey), beforeWallet);
});

test("laundry uses its own physical target while reusing the same clock lock", async () => {
  const f = fixture();
  const oldWallet = f.records.get(walletKey);
  const request = {
    sceneEpoch: live.sceneEpoch,
    quote: {
      action: "wash-and-hang",
      leaseId: lease,
      before: 480,
      after: 500,
    } as const,
  };
  assert.deepEqual(
    await writeLifeHomeLaundry(
      scope,
      { ...request, getPresence: () => live },
      f.storage,
      f.locks,
    ),
    { state: "changed" },
  );
  assert.deepEqual(f.writes, []);
  const wardrobe = {
    ...live,
    target: lifeHome.laundry,
    player: { x: 1.65, y: 5.55 },
    objects: [
      { id: lifeHome.laundry, kind: "object", visible: true, x: 0.68, y: 5.65 },
    ],
  } as const satisfies LifeHomeMealPresence;
  assert.deepEqual(
    await writeLifeHomeLaundry(
      scope,
      { ...request, getPresence: () => wardrobe },
      f.storage,
      f.locks,
    ),
    { state: "saved", clock: { version: 1, elapsedMinutes: 500 } },
  );
  assert.deepEqual(f.writes, [clockKey]);
  assert.equal(f.records.get(walletKey), oldWallet);
});

test("two checkouts from the decoration desk create just one debit and a later placement stays free", async () => {
  const f = fixture();
  const desk = {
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
  } as const satisfies LifeHomeMealPresence;
  const originalClock = f.records.get(clockKey);
  const quote = {
    sceneEpoch: live.sceneEpoch,
    getPresence: () => desk,
    command: {
      action: "buy",
      priceFen: 800,
      expectedRevision: 2,
      expectedLeaseId: lease,
    },
  } as const;
  assert.deepEqual(
    await writeLifeHomePlant(
      scope,
      { ...quote, getPresence: () => live },
      f.storage,
      f.locks,
    ),
    { state: "changed" },
  );
  assert.deepEqual(f.writes, []);
  const [paid, replayed] = await Promise.all([
    writeLifeHomePlant(scope, quote, f.storage, f.locks),
    writeLifeHomePlant(scope, quote, f.storage, f.locks),
  ]);
  assert.equal(paid.state, "saved");
  assert.deepEqual(replayed, paid);
  assert.deepEqual(f.writes, [walletKey]);
  if (paid.state !== "saved") return;
  const applied = await writeLifeHomePlant(
    scope,
    {
      ...quote,
      command: {
        action: "place",
        slot: "kitchen-edge",
        expectedRevision: paid.revision,
        expectedLeaseId: lease,
      },
    },
    f.storage,
    f.locks,
  );
  assert.ok(applied.state === "saved");
  assert.equal(applied.inventory.fen, 5700);
  assert.deepEqual(applied.inventory.wallet, paid.inventory.wallet);
  assert.deepEqual(f.writes, [walletKey, walletKey]);
  assert.equal(f.records.get(clockKey), originalClock);
  assert.equal(f.records.get(travelKey), "Do not touch");
});

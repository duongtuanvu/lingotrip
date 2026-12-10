import assert from "node:assert/strict";
import test from "node:test";
import { getLifeWaterQuote } from "../packages/core/life-water-purchase.ts";
import {
  loadLifeWallet,
  writeLifeWallet,
} from "../apps/web/src/life-wallet-storage.ts";

const lifeKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const china = { destination: "china", world: "hotel" } as const;
const init = { kind: "initialize" } as const;
const credit = (expectedRevision: number) =>
  ({
    kind: "transact",
    expectedRevision,
    entry: { kind: "wage", shiftId: "shift-day-1", amountFen: 3000 },
  }) as const;

function fixtures() {
  const legacy = '{"version":1,"preserve":"original Travel data"}';
  const data = new Map([[travelKey, legacy]]);
  const reads: string[] = [];
  const writes: string[] = [];
  const storage = {
    getItem(key: string) {
      reads.push(key);
      return data.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      writes.push(key);
      data.set(key, value);
    },
  };
  const locked: string[] = [];
  const locks = {
    request(name: string, fn: (lock: Lock | null) => unknown) {
      locked.push(name);
      return Promise.resolve(fn(null));
    },
  } as Pick<LockManager, "request">;
  return { data, legacy, reads, writes, storage, locked, locks };
}

test("read is passive and initialization uses a zero Life balance, not the Travel slot", async () => {
  const f = fixtures();
  assert.deepEqual(loadLifeWallet(china, f.storage), { state: "empty" });
  assert.deepEqual(f.writes, []);
  const opened = await writeLifeWallet(china, init, f.storage, f.locks);
  assert.equal(opened.state, "saved");
  if (opened.state !== "saved") throw Error("Expected Life wallet");
  assert.equal(opened.revision, 0);
  assert.equal(opened.inventory.fen, 0);
  assert.deepEqual(opened.inventory.wallet, []);
  assert.deepEqual(
    opened,
    loadLifeWallet({ ...china, world: "market" }, f.storage),
  );
  assert.equal(f.data.get(travelKey), f.legacy);
  assert.ok(f.reads.every((key) => key === lifeKey));
  assert.deepEqual(f.writes, [lifeKey]);
  assert.deepEqual(f.locked, [lifeKey]);
});

test("shift wages use the ledger; stale writes and duplicate credits cannot replay", async () => {
  const f = fixtures();
  await writeLifeWallet(china, init, f.storage, f.locks);
  assert.equal(
    (await writeLifeWallet(china, credit(0), f.storage, f.locks)).state,
    "saved",
  );
  assert.deepEqual(
    await writeLifeWallet(china, credit(0), f.storage, f.locks),
    { state: "changed" },
  );
  assert.deepEqual(
    await writeLifeWallet(china, credit(1), f.storage, f.locks),
    {
      state: "rejected",
      reason: "duplicate",
    },
  );
  const current = loadLifeWallet(china, f.storage);
  assert.equal(current.state, "saved");
  if (current.state !== "saved") throw Error("Expected Life wallet");
  assert.equal(current.revision, 1);
  assert.equal(current.inventory.fen, 3000);
  assert.equal(current.inventory.wallet.length, 1);
  assert.equal(f.writes.length, 2);
  assert.equal(f.data.get(travelKey), f.legacy);
});

test("unsupported and mismatched worlds never touch storage", async () => {
  const f = fixtures();
  const uk = { destination: "uk", world: "london-cafe" } as const;
  assert.deepEqual(loadLifeWallet(uk, f.storage), { state: "unsupported" });
  assert.deepEqual(await writeLifeWallet(uk, init, f.storage, f.locks), {
    state: "unsupported",
  });
  assert.deepEqual(
    await writeLifeWallet(
      { ...china, world: uk.world },
      init,
      f.storage,
      f.locks,
    ),
    { state: "invalid" },
  );
  assert.deepEqual(f.reads, []);
  assert.deepEqual(f.writes, []);
  assert.deepEqual(f.locked, []);
});

test("malformed, unsupported-version and phantom balance slots stay byte-identical", async () => {
  for (const old of [
    "{}",
    "broken",
    '{"version":2,"destination":"china"}',
    '{"version":1,"destination":"china","inventory":{"version":1,"journey":"beijing","openingFen":500,"fen":500,"lines":[],"wallet":[],"applied":[]}}',
  ]) {
    const f = fixtures();
    f.data.set(lifeKey, old);
    assert.deepEqual(loadLifeWallet(china, f.storage), { state: "invalid" });
    assert.deepEqual(await writeLifeWallet(china, init, f.storage, f.locks), {
      state: "invalid",
    });
    assert.deepEqual(f.writes, []);
    assert.equal(f.data.get(lifeKey), old);
  }
});

test("absent or denied lock and inaccessible storage cannot write a wallet", async () => {
  const f = fixtures();
  assert.deepEqual(await writeLifeWallet(china, init, f.storage, undefined), {
    state: "unavailable",
  });
  const deniedLock = {
    request: async () => {
      throw Error("blocked");
    },
  } as Pick<LockManager, "request">;
  assert.deepEqual(await writeLifeWallet(china, init, f.storage, deniedLock), {
    state: "unavailable",
  });
  const deniedStorage = {
    getItem() {
      throw Error("blocked");
    },
    setItem: f.storage.setItem,
  };
  assert.deepEqual(loadLifeWallet(china, deniedStorage), {
    state: "unavailable",
  });
  assert.deepEqual(await writeLifeWallet(china, init, deniedStorage, f.locks), {
    state: "unavailable",
  });
  assert.deepEqual(f.writes, []);
});

test("a Life debit cannot overdraw and can only be applied once", async () => {
  const f = fixtures();
  await writeLifeWallet(china, init, f.storage, f.locks);
  await writeLifeWallet(china, credit(0), f.storage, f.locks);
  const debit = {
    kind: "transact",
    expectedRevision: 1,
    entry: { kind: "expense", expenseId: "meal-day-1", amountFen: 3100 },
  } as const;
  assert.deepEqual(await writeLifeWallet(china, debit, f.storage, f.locks), {
    state: "rejected",
    reason: "balance",
  });
  const valid = { ...debit, entry: { ...debit.entry, amountFen: 300 } };
  const result = await writeLifeWallet(china, valid, f.storage, f.locks);
  assert.equal(result.state, "saved");
  if (result.state !== "saved") throw Error("Expected Life wallet");
  assert.equal(result.inventory.fen, 2700);
  assert.deepEqual(
    await writeLifeWallet(
      china,
      { ...valid, expectedRevision: 2 },
      f.storage,
      f.locks,
    ),
    {
      state: "rejected",
      reason: "duplicate",
    },
  );
  assert.equal(f.data.get(travelKey), f.legacy);
});

test("water checkout commits the wallet and bottle atomically, and replay does not write", async () => {
  const f = fixtures();
  const shop = { ...china, world: "convenience" } as const;
  await writeLifeWallet(shop, init, f.storage, f.locks);
  const funded = await writeLifeWallet(shop, credit(0), f.storage, f.locks);
  assert.equal(funded.state, "saved");
  if (funded.state !== "saved") throw Error("Expected Life wallet");
  const quote = getLifeWaterQuote({ mode: "life", ...shop }, funded.inventory);
  assert.ok(quote);
  const command = { kind: "purchase-water", quote } as const;
  const next = await writeLifeWallet(shop, command, f.storage, f.locks);
  assert.equal(next.state, "saved");
  if (next.state !== "saved") throw Error("Expected Life wallet");
  assert.equal(next.inventory.fen, 2700);
  assert.equal(
    next.inventory.lines.some(
      (line) =>
        line.kind === "stack" &&
        line.item === "water" &&
        line.owner === "player" &&
        line.count === 1,
    ),
    true,
  );
  assert.deepEqual(
    await writeLifeWallet(shop, command, f.storage, f.locks),
    next,
  );
  assert.equal(f.writes.length, 3);
  assert.equal(f.data.get(travelKey), f.legacy);
});

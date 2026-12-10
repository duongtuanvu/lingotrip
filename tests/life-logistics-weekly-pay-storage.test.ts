import assert from "node:assert/strict";
import test from "node:test";
import {
  claimLogisticsWage,
  claimLogisticsWeeklyPay,
  inspectLogisticsWeeklyPay,
  legacyLogisticsKey,
  logisticsKey,
  type LifeLogisticsWeeklyPayPresence,
} from "../apps/web/src/life-logistics-storage.ts";
import { loadLifeWallet } from "../apps/web/src/life-wallet-storage.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";

const scope = {
  destination: "china",
  world: "market",
  role: "logistics",
  preview: true,
} as const;
const live: LifeLogisticsWeeklyPayPresence = {
  ...scope,
  mode: "life",
  active: true,
  layered: true,
  navigating: false,
  sceneEpoch: 2,
  player: { x: 6.5, y: 6.75 },
  approach: { x: 6.5, y: 6.75 },
  target: { id: "sun", x: 6.5, y: 5.8, visible: true, settled: true },
};
const walletKey = "lingotrip:life:wallet:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const rawClock = (day: number) =>
  JSON.stringify({
    version: 1,
    destination: "china",
    clock: createLifeClock((day - 1) * 1440 + 540),
  });

function fixture() {
  const original = {
    version: 2,
    day: 8,
    product: "sugar",
    phase: "handed-off",
    paidShift: true,
    earnedDays: [1, 3, 8],
  };
  const records = new Map([
    [clockKey, rawClock(8)],
    [logisticsKey, JSON.stringify(original)],
  ]);
  const writes: string[] = [];
  const lockOrder: string[] = [];
  const tails = new Map<string, Promise<unknown>>();
  const io = {
    getItem: (key: string) => records.get(key) ?? null,
    setItem: (key: string, value: string) => {
      writes.push(key);
      records.set(key, value);
    },
  };
  const locks = {
    request(key: string, callback: () => unknown) {
      lockOrder.push(key);
      const result = (tails.get(key) ?? Promise.resolve())
        .catch(() => undefined)
        .then(callback);
      tails.set(key, result);
      return result;
    },
  } as Pick<LockManager, "request">;
  const quote = () => {
    const view = inspectLogisticsWeeklyPay(scope, io);
    assert.equal(view.state, "ready");
    if (view.state !== "ready") throw new Error("Missing quote");
    return view.quote;
  };
  return { io, locks, records, writes, lockOrder, quote, original };
}

test("new wallet receives one atomic closed-week payment and leaves the open-week shift", async () => {
  const { io, locks, writes, lockOrder, quote, records } = fixture();
  const shown = quote();
  assert.deepEqual(shown.days, [1, 3]);
  assert.equal(shown.amountFen, 1200);
  assert.deepEqual(writes, []);
  const result = await claimLogisticsWeeklyPay(
    scope,
    { quote: shown, sceneEpoch: 2, getPresence: () => live },
    io,
    locks,
  );
  assert.equal(result.state, "saved");
  assert.deepEqual(lockOrder, [clockKey, legacyLogisticsKey, walletKey]);
  assert.deepEqual(writes, [walletKey, logisticsKey]);
  const wallet = loadLifeWallet(scope, io);
  assert.equal(wallet.state, "saved");
  if (wallet.state === "saved") {
    assert.equal(wallet.inventory.fen, 1200);
    assert.deepEqual(wallet.inventory.applied, [
      "life-wage-logistics-day-1",
      "life-wage-logistics-day-3",
    ]);
  }
  assert.deepEqual(JSON.parse(records.get(logisticsKey) ?? "").earnedDays, [8]);
  assert.equal(inspectLogisticsWeeklyPay(scope, io).state, "none");
});

test("concurrent daily claim and stale weekly confirmation never duplicate wages", async () => {
  const { io, locks, quote } = fixture();
  const input = { quote: quote(), sceneEpoch: 2, getPresence: () => live };
  const [daily, weekly] = await Promise.all([
    claimLogisticsWage(scope, 1, io, locks),
    claimLogisticsWeeklyPay(scope, input, io, locks),
  ]);
  assert.equal(daily, "paid");
  assert.equal(weekly.state, "changed");
  assert.deepEqual(quote().days, [3]);
});

test("leaving Sun or advancing time under the wallet lock cancels without initializing", async () => {
  for (const moved of [true, false]) {
    const { io, locks, records, writes, quote } = fixture();
    const shown = quote();
    let sampled = 0;
    const result = await claimLogisticsWeeklyPay(
      scope,
      {
        quote: shown,
        sceneEpoch: 2,
        getPresence: () => {
          if (++sampled === 2) {
            if (moved) return { ...live, navigating: true };
            records.set(clockKey, rawClock(15));
          }
          return live;
        },
      },
      io,
      locks,
    );
    assert.equal(result.state, "changed");
    assert.deepEqual(writes, []);
    assert.equal(records.has(walletKey), false);
  }
});

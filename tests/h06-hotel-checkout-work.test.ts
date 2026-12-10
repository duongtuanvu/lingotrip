import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceHotelCheckoutWork,
  hotelCheckoutWorkKey,
  readHotelCheckoutWork,
  type CheckoutWorkContext,
} from "../apps/web/src/life-hotel-checkout-work.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import { postLifeWalletEntry } from "../packages/core/life-wallet.ts";

const context = {
  destination: "china",
  world: "hotel",
  role: "hospitality",
} satisfies CheckoutWorkContext;
const walletKey = "lingotrip:life:wallet:v1:china";
const empty: InventoryState = {
  version: 1,
  journey: "beijing",
  fen: 0,
  openingFen: 0,
  applied: [],
  wallet: [],
  lines: [],
};
function harness(id = "hotel-wang-training-d3-s840", amountFen = 800) {
  const paid = postLifeWalletEntry("china", empty, {
    kind: "wage",
    shiftId: id,
    amountFen,
  });
  assert(paid.ok);
  const snapshot = JSON.stringify({
    version: 1,
    destination: "china",
    inventory: paid.state,
  });
  const data = new Map([
    [walletKey, snapshot],
    ["travel", "untouched"],
  ]);
  const store = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
  let active: Promise<unknown> = Promise.resolve();
  const locks = {
    request(_key: string, run: () => unknown) {
      const next = active.then(run);
      active = next.catch(() => undefined);
      return next;
    },
  } as Pick<LockManager, "request">;
  return { data, store, locks, snapshot };
}

test("only verified paid hospitality training in the existing China hotel opens checkout", () => {
  const valid = harness();
  assert.deepEqual(readHotelCheckoutWork(context, valid.store), {
    state: "ready",
    stage: "clarify",
    trainingDay: 3,
  });
  for (const scope of [
    { ...context, role: "logistics" },
    { ...context, destination: "uk" },
    { ...context, world: "hotel-guest-room" },
  ] satisfies CheckoutWorkContext[]) {
    assert.equal(readHotelCheckoutWork(scope, valid.store).state, "locked");
  }
  for (const [id, cents] of [
    ["hotel-wang-training-d1-s840", 800],
    ["hotel-wang-training-d3-s840", 799],
    ["hotel-wang-training-d3-s841", 800],
    ["other-work", 800],
  ] as const) {
    assert.equal(
      readHotelCheckoutWork(context, harness(id, cents).store).state,
      "locked",
    );
  }
  valid.data.delete(walletKey);
  assert.equal(readHotelCheckoutWork(context, valid.store).state, "locked");
});

test("only verified choices advance; refresh and stale tabs never regress a stage or write funds", async () => {
  const { data, store, locks, snapshot } = harness();
  assert.equal(
    (
      await advanceHotelCheckoutWork(
        context,
        "clarify",
        "return-card",
        store,
        locks,
      )
    ).state,
    "changed",
  );
  assert.equal(data.has(hotelCheckoutWorkKey), false);
  const request = () =>
    advanceHotelCheckoutWork(
      context,
      "clarify",
      "clarify-intent",
      store,
      locks,
    );
  assert.deepEqual(
    (await Promise.all([request(), request()])).map((x) => x.state),
    ["ready", "changed"],
  );
  assert.deepEqual(readHotelCheckoutWork(context, store), {
    state: "ready",
    stage: "request-card",
    trainingDay: 3,
  });
  assert.equal(
    (
      await advanceHotelCheckoutWork(
        context,
        "request-card",
        "return-card",
        store,
        locks,
      )
    ).state,
    "ready",
  );
  assert.equal((await request()).state, "changed");
  assert.deepEqual(readHotelCheckoutWork(context, store), {
    state: "ready",
    stage: "completed",
    trainingDay: 3,
  });
  assert.equal(data.get(walletKey), snapshot);
  assert.equal(data.get("travel"), "untouched");
});

test("unknown, damaged and unrelated saves are not overwritten; locks and storage fail closed", async () => {
  const { data, store, locks } = harness();
  for (const body of [
    "{",
    '{"version":2,"stage":"completed","trainingDay":3}',
    '{"version":1,"stage":"completed","trainingDay":5}',
    '{"version":1,"stage":"payout","trainingDay":3}',
  ]) {
    data.set(hotelCheckoutWorkKey, body);
    assert.equal(
      (
        await advanceHotelCheckoutWork(
          context,
          "clarify",
          "clarify-intent",
          store,
          locks,
        )
      ).state,
      "invalid",
    );
    assert.equal(data.get(hotelCheckoutWorkKey), body);
  }
  data.delete(hotelCheckoutWorkKey);
  assert.equal(
    (
      await advanceHotelCheckoutWork(
        context,
        "clarify",
        "clarify-intent",
        store,
        undefined,
      )
    ).state,
    "unavailable",
  );
  const paused = {
    ...store,
    setItem: () => {
      throw new Error("quota");
    },
  };
  assert.equal(
    (
      await advanceHotelCheckoutWork(
        context,
        "clarify",
        "clarify-intent",
        paused,
        locks,
      )
    ).state,
    "unavailable",
  );
  assert.equal(data.has(hotelCheckoutWorkKey), false);
});

import assert from "node:assert/strict";
import test from "node:test";
import {
  hotelCheckoutWorkKey,
  type CheckoutWorkContext,
} from "../apps/web/src/life-hotel-checkout-work.ts";
import {
  lateCheckoutKey,
  readHotelLateCheckout,
  writeHotelLateCheckout,
} from "../apps/web/src/life-hotel-late-checkout.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import { postLifeWalletEntry } from "../packages/core/life-wallet.ts";

const scope = {
  destination: "china",
  world: "hotel",
  role: "hospitality",
} satisfies CheckoutWorkContext;
const walletKey = "lingotrip:life:wallet:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const receive = { at: "wang", type: "receive" } as const;
const readPolicy = { at: "guest-services", type: "read-policy" } as const;
const correct = { at: "wang", type: "answer", choice: "limit-14" } as const;
const wrong = { ...correct, choice: "allow-15" } as const;
const earlyCheckout = (stage: string) =>
  JSON.stringify({ version: 1, trainingDay: 3, stage });

function harness() {
  const empty: InventoryState = {
    version: 1,
    journey: "beijing",
    fen: 0,
    openingFen: 0,
    applied: [],
    wallet: [],
    lines: [],
  };
  const wage = postLifeWalletEntry("china", empty, {
    kind: "wage",
    shiftId: "hotel-wang-training-d3-s840",
    amountFen: 800,
  });
  assert(wage.ok);
  const data = new Map([
    [
      walletKey,
      JSON.stringify({
        version: 1,
        destination: "china",
        inventory: wage.state,
      }),
    ],
    [hotelCheckoutWorkKey, earlyCheckout("completed")],
    [
      clockKey,
      JSON.stringify({
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 3720 },
      }),
    ],
    [travelKey, "unchanged"],
  ]);
  const store = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
  const immutable = new Map(data);
  let active: Promise<unknown> = Promise.resolve();
  const locks = {
    request(_key: string, run: () => unknown) {
      const next = active.then(run);
      active = next.catch(() => undefined);
      return next;
    },
  } as Pick<LockManager, "request">;
  return { data, store, locks, immutable };
}

test("only correctly completed H06 with real training evidence unlocks the hotel staff request", () => {
  const { data, store } = harness();
  assert.deepEqual(readHotelLateCheckout(scope, store), {
    state: "ready",
    stage: "available",
    trainingDay: 3,
  });
  assert.equal(
    readHotelLateCheckout({ ...scope, role: "retail" }, store).state,
    "locked",
  );
  assert.equal(
    readHotelLateCheckout({ ...scope, world: "hotel-guest-room" }, store).state,
    "locked",
  );
  data.set(hotelCheckoutWorkKey, earlyCheckout("request-card"));
  assert.equal(readHotelLateCheckout(scope, store).state, "locked");
  data.set(hotelCheckoutWorkKey, earlyCheckout("completed"));
  data.delete(walletKey);
  assert.equal(readHotelLateCheckout(scope, store).state, "locked");
});

test("require board and correct host answer; wrong choices and concurrent retries do not mutate other data", async () => {
  const { data, store, locks, immutable } = harness();
  assert.equal(
    (await writeHotelLateCheckout(scope, "available", readPolicy, store, locks))
      .state,
    "changed",
  );
  assert.equal(data.has(lateCheckoutKey), false);
  assert.equal(
    (await writeHotelLateCheckout(scope, "available", receive, store, locks))
      .state,
    "ready",
  );
  assert.equal(
    (await writeHotelLateCheckout(scope, "requested", correct, store, locks))
      .state,
    "changed",
  );
  assert.equal(
    (await writeHotelLateCheckout(scope, "requested", readPolicy, store, locks))
      .state,
    "ready",
  );
  const before = store.getItem(lateCheckoutKey);
  assert.equal(
    (await writeHotelLateCheckout(scope, "policy-read", wrong, store, locks))
      .state,
    "wrong",
  );
  assert.equal(store.getItem(lateCheckoutKey), before);
  const responses = await Promise.all([
    writeHotelLateCheckout(scope, "policy-read", correct, store, locks),
    writeHotelLateCheckout(scope, "policy-read", correct, store, locks),
  ]);
  assert.deepEqual(
    responses.map((x) => x.state),
    ["ready", "changed"],
  );
  assert.equal(
    (await writeHotelLateCheckout(scope, "completed", correct, store, locks))
      .state,
    "changed",
  );
  assert.deepEqual(readHotelLateCheckout(scope, store), {
    state: "ready",
    stage: "completed",
    trainingDay: 3,
  });
  for (const [key, value] of immutable)
    assert.equal(store.getItem(key), value, key);
});

test("mismatched, unknown or inaccessible progress is not discarded or overwritten", async () => {
  const { data, store, locks } = harness();
  for (const raw of [
    "{",
    '{"version":2,"trainingDay":3,"stage":"requested"}',
    '{"version":1,"trainingDay":4,"stage":"completed"}',
    '{"version":1,"trainingDay":3,"stage":"available"}',
  ]) {
    data.set(lateCheckoutKey, raw);
    assert.equal(readHotelLateCheckout(scope, store).state, "invalid");
    assert.equal(
      (await writeHotelLateCheckout(scope, "available", receive, store, locks))
        .state,
      "invalid",
    );
    assert.equal(store.getItem(lateCheckoutKey), raw);
  }
  data.delete(lateCheckoutKey);
  assert.equal(
    (
      await writeHotelLateCheckout(
        scope,
        "available",
        receive,
        store,
        undefined,
      )
    ).state,
    "unavailable",
  );
  assert.equal(
    (
      await writeHotelLateCheckout(
        scope,
        "available",
        receive,
        {
          ...store,
          setItem() {
            throw new Error("quota");
          },
        },
        locks,
      )
    ).state,
    "unavailable",
  );
  assert.equal(data.has(lateCheckoutKey), false);
});

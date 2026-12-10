import assert from "node:assert/strict";
import { test } from "node:test";
import {
  inspectRetail,
  retailKey,
  writeRetail,
} from "../apps/web/src/life-retail-storage.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  lifeRolesFor,
  readLifeCharacter,
} from "../packages/core/life-character.ts";
import {
  advanceRetail,
  decodeRetailDay,
  retailOrder,
} from "../packages/core/life-retail.ts";
import { resolveLifeStart } from "../packages/core/life-start-scenario.ts";

const context = { destination: "china", world: "convenience", role: "retail" };
const day1 = createLifeClock(8 * 60),
  day2 = createLifeClock(24 * 60 + 8 * 60),
  closed = createLifeClock(12 * 60);
const receive = { type: "receive", at: "qiao" } as const;
const correct = {
  type: "pack",
  at: "labels",
  choice: { product: "water", bottles: 2 },
} as const;
const handoff = { type: "handoff", at: "cashier-board" } as const;
const clockKey = "lingotrip:life:clock:v1:china";

test("retail role is Beijing-only with its own settling start; other starts stay intact", () => {
  const profile = {
    name: "An",
    look: "traveler-male",
    destination: "china",
    role: "retail",
    beginning: "settling",
    goal: "career",
  };
  assert.equal(readLifeCharacter(profile)?.role, "retail");
  assert.equal(readLifeCharacter({ ...profile, destination: "uk" }), undefined);
  assert.equal(Object.hasOwn(lifeRolesFor("uk"), "retail"), false);
  assert.equal(
    resolveLifeStart("china", "settling", "retail").world,
    "convenience",
  );
  assert.equal(
    resolveLifeStart("china", "arrival", "retail").world,
    "pek-arrivals",
  );
  assert.equal(
    resolveLifeStart("china", "settling", "hospitality").world,
    "hotel",
  );
  assert.equal(resolveLifeStart("uk", "settling").world, "london-cafe");
});

test("retail order requires the right role, shift, site, product and quantity", () => {
  assert.equal(
    advanceRetail({ ...context, role: "logistics" }, day1, 1, null, receive)
      .state,
    "closed",
  );
  assert.equal(
    advanceRetail(context, closed, 1, null, receive).state,
    "closed",
  );
  assert.equal(
    advanceRetail({ ...context, world: "hotel" }, day1, 1, null, receive).state,
    "closed",
  );
  assert.equal(advanceRetail(context, day2, 1, null, receive).state, "closed");
  assert.equal(advanceRetail(context, day1, 1, null, handoff).state, "stale");
  const begun = advanceRetail(context, day1, 1, null, receive);
  assert.equal(begun.state, "saved");
  if (begun.state !== "saved") return;
  assert.equal(
    advanceRetail(context, day1, 1, begun.value, { ...correct, at: "qiao" })
      .state,
    "stale",
  );
  assert.equal(
    advanceRetail(context, day1, 1, begun.value, {
      ...correct,
      choice: { product: "milk", bottles: 2 },
    }).state,
    "wrong-product",
  );
  assert.equal(
    advanceRetail(context, day1, 1, begun.value, {
      ...correct,
      choice: { product: "water", bottles: 1 },
    }).state,
    "wrong-quantity",
  );
  const packed = advanceRetail(context, day1, 1, begun.value, correct);
  assert.equal(packed.state, "saved");
  if (packed.state !== "saved") return;
  const done = advanceRetail(context, day1, 1, packed.value, handoff);
  assert.equal(done.state, "saved");
  if (done.state !== "saved") return;
  assert.equal(
    advanceRetail(context, day1, 1, done.value, handoff).state,
    "stale",
  );
  assert.equal(
    advanceRetail(context, day2, 2, done.value, receive).state,
    "saved",
  );
  assert.deepEqual(retailOrder(2), { product: "milk", bottles: 2 });
  assert.equal(decodeRetailDay({ ...done.value, day: 6 }), undefined);
  assert.equal(
    decodeRetailDay({ ...done.value, stage: "fabricated" }),
    undefined,
  );
});

test("retail storage persists one local day without touching personal Wallet or Travel, and refuses corruption", async () => {
  const wallet = "lingotrip:life:wallet:v1:china",
    travel = "lingotrip:rpg:inventory:beijing:v1";
  const data = new Map([
    [wallet, "personal"],
    [travel, "travel"],
  ]);
  const io = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
  const locks = {
    request: async (_: string, fn: () => unknown) => fn(),
  } as Pick<LockManager, "request">;
  assert.equal(
    (await writeRetail(context, 1, receive, io, undefined)).state,
    "unavailable",
  );
  assert.equal(
    (await writeRetail(context, 1, receive, io, locks)).state,
    "saved",
  );
  assert.equal(
    (await writeRetail(context, 1, correct, io, locks)).state,
    "saved",
  );
  assert.equal(
    (await writeRetail(context, 1, handoff, io, locks)).state,
    "saved",
  );
  assert.deepEqual(inspectRetail(context, io), {
    state: "open",
    day: 1,
    stage: "handed-over",
  });
  data.set(
    clockKey,
    JSON.stringify({ version: 1, destination: "china", clock: day2 }),
  );
  assert.deepEqual(inspectRetail(context, io), {
    state: "open",
    day: 2,
    stage: undefined,
  });
  assert.equal(
    (await writeRetail(context, 2, receive, io, locks)).state,
    "saved",
  );
  assert.equal(data.get(wallet), "personal");
  assert.equal(data.get(travel), "travel");
  data.set(retailKey, "corrupt");
  assert.equal(inspectRetail(context, io).state, "unavailable");
  assert.equal(
    (await writeRetail(context, 2, correct, io, locks)).state,
    "unavailable",
  );
  assert.equal(data.get(retailKey), "corrupt");
});

import assert from "node:assert/strict";
import test from "node:test";
import {
  homePlantPrice,
  readHomePlant,
  transactHomePlant,
} from "../packages/core/life-home-plant-ownership.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import { lifeHome, lifeWorldById } from "../packages/core/life-worlds.ts";
import { lifeApartmentLayout } from "../apps/web/src/life-apartment.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";

const home = { mode: "life", destination: "china", world: lifeHome.world };
const layout = lifeApartmentLayout(
  lifeWorldById("china", lifeHome.world)!,
  true,
  true,
);
const time = createLifeClock(480);
const lease = "life-expense-apartment-lease-d1";
const rental: InventoryState = {
  version: 1,
  journey: "beijing",
  openingFen: 0,
  fen: 6500,
  applied: ["life-wage-test", lease],
  wallet: [
    { id: "life-wage-test", afterFen: 10000, deltaFen: 10000 },
    { id: lease, afterFen: 6500, deltaFen: -3500 },
  ],
  lines: [],
};
type Command = Parameters<typeof transactHomePlant>[4];
type Choice = Extract<Command, { action: "place" }>["slot"];
const buy = {
  action: "buy",
  priceFen: 800,
  expectedRevision: 2,
  expectedLeaseId: lease,
} as const;
const place = (state: InventoryState, slot: Choice) =>
  ({
    action: "place",
    slot,
    expectedRevision: state.applied.length,
    expectedLeaseId: lease,
  }) as const;

test("buy once, move, and stow restore clear ownership without charging for layout", () => {
  const initial = structuredClone(rental);
  const bought = transactHomePlant(home, rental, time, layout, buy);
  assert.ok(bought.ok && bought.applied);
  assert.equal(homePlantPrice.fen, 800);
  assert.equal(bought.state.fen, 5700);
  assert.deepEqual(bought.state.wallet.at(-1), {
    id: homePlantPrice.buyId,
    deltaFen: -800,
    afterFen: 5700,
  });
  const duplicate = transactHomePlant(home, bought.state, time, layout, buy);
  assert.deepEqual(duplicate, {
    ok: true,
    state: bought.state,
    applied: false,
  });
  const first = transactHomePlant(
    home,
    bought.state,
    time,
    layout,
    place(bought.state, "kitchen-edge"),
  );
  assert.ok(first.ok);
  const moved = transactHomePlant(
    home,
    first.state,
    time,
    layout,
    place(first.state, "kitchen-wall"),
  );
  assert.ok(moved.ok);
  const restored = JSON.parse(JSON.stringify(moved.state));
  assert.deepEqual(readHomePlant(home, restored), {
    owned: true,
    slot: "kitchen-wall",
  });
  const stowed = transactHomePlant(home, restored, time, layout, {
    action: "remove",
    expectedRevision: restored.applied.length,
    expectedLeaseId: lease,
  });
  assert.ok(stowed.ok);
  assert.deepEqual(readHomePlant(home, stowed.state), { owned: true });
  assert.deepEqual(stowed.state.wallet, bought.state.wallet);
  assert.deepEqual(stowed.state.lines, initial.lines);
  assert.deepEqual(rental, initial);
});

test("lease, safe placement, revision and ownership are all mandatory", () => {
  assert.deepEqual(
    transactHomePlant(
      home,
      rental,
      time,
      layout,
      place(rental, "kitchen-wall"),
    ),
    { ok: false, reason: "not-owned" },
  );
  assert.deepEqual(
    transactHomePlant(
      home,
      rental,
      createLifeClock(14 * 1440 + 720),
      layout,
      buy,
    ),
    { ok: false, reason: "changed" },
  );
  const bought = transactHomePlant(home, rental, time, layout, buy);
  assert.ok(bought.ok);
  assert.deepEqual(
    transactHomePlant(
      home,
      bought.state,
      time,
      layout,
      place(rental, "kitchen-wall"),
    ),
    { ok: false, reason: "changed" },
  );
  const unsafe = { ...layout, spawn: { x: 8, y: 2.55 } };
  assert.deepEqual(
    transactHomePlant(
      home,
      bought.state,
      time,
      unsafe,
      place(bought.state, "kitchen-edge"),
    ),
    { ok: false, reason: "out-of-reach" },
  );
  assert.equal(
    readHomePlant({ ...home, mode: "travel" }, bought.state),
    undefined,
  );
  const malformed = {
    ...bought.state,
    applied: [...bought.state.applied, "j04-plant-v1-r02-remove"],
  };
  assert.equal(readHomePlant(home, malformed), undefined);
});

test("a plant does not consume the last slots reserved for an active meal", () => {
  const full = {
    ...rental,
    applied: [
      ...rental.applied,
      ...Array.from({ length: 4089 }, (_, i) => `fixture-prior-${i}`),
      "j02-meal-v1-te-r4091-prep",
    ],
  };
  const command = { ...buy, expectedRevision: 4092 };
  const snapshot = JSON.stringify(full);
  assert.equal(full.applied.length, 4092);
  assert.deepEqual(transactHomePlant(home, full, time, layout, command), {
    ok: false,
    reason: "capacity",
  });
  assert.equal(JSON.stringify(full), snapshot);
});

import assert from "node:assert/strict";
import test from "node:test";
import {
  transactInventory,
  type InventoryState,
} from "../packages/core/inventory.ts";
import { quoteLifeFoodBasketV2 } from "../packages/core/life-food-basket-v2.ts";
import { quoteLifeFoodBasketV4 } from "../packages/core/life-food-basket-v4.ts";
import { confirmLifeFoodPurchaseV2 } from "../packages/core/life-food-purchase-v2.ts";
import { confirmLifeFoodPurchaseV4 } from "../packages/core/life-food-purchase-v4.ts";
import { advanceLifeHomeMeal } from "../packages/core/life-home-meal.ts";
import { lifeHome } from "../packages/core/life-worlds.ts";

import {
  isLifeStoryEvidenceKey,
  readLifeStoryEvidence,
} from "../apps/web/src/life-story-evidence.ts";
import { marketAppointmentKey } from "../apps/web/src/life-market-appointment-storage.ts";
import { officeShiftStorageKey } from "../apps/web/src/life-office-shift-storage.ts";
import { officeConflictKey } from "../apps/web/src/life-office-conflict-storage.ts";
import { lifeOfficeFriendshipKey } from "../apps/web/src/life-office-friendship.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  advanceMarketAppointment,
  marketAppointment,
  type MarketAppointmentInput,
} from "../packages/core/life-market-appointment.ts";
import type { LifeCharacter } from "../packages/core/life-character.ts";
import { emptyLifeWallet } from "../apps/web/src/life-wallet-storage.ts";
import { postLifeWalletEntry } from "../packages/core/life-wallet.ts";
const home = { mode: "life", destination: "china", world: lifeHome.world };
const market = { ...home, world: "market" };
function groceries() {
  const empty: InventoryState = {
    version: 1,
    journey: "beijing",
    openingFen: 0,
    fen: 0,
    applied: [],
    lines: [],
    wallet: [],
  };
  const paid = transactInventory(empty, {
    type: "credit",
    id: "life-wage-j02-test",
    fen: 3000,
  });
  assert.ok(paid.ok);
  const tomato = quoteLifeFoodBasketV2(market, paid.state.applied.length, [
    { item: "tomato", quantity: 4 },
  ])!;
  const tomatoes = confirmLifeFoodPurchaseV2(market, paid.state, tomato);
  assert.ok(tomatoes.ok);
  const egg = quoteLifeFoodBasketV4(market, tomatoes.state.applied.length, [
    { item: "egg", quantity: 4 },
  ])!;
  const eggs = confirmLifeFoodPurchaseV4(market, tomatoes.state, egg);
  assert.ok(eggs.ok);
  return { state: eggs.state, tomato: tomatoes.receipt, egg: eggs.receipt };
}
type Request = Parameters<typeof advanceLifeHomeMeal>[2];
const order = (
  state: InventoryState,
  base: number,
  action: Request["action"],
): Request => ({
  base,
  action,
  expectedRevision: state.applied.length,
  target:
    action === "serve" || action === "eat" ? lifeHome.table : lifeHome.kitchen,
});

const marketScope = {
  mode: "life",
  destination: "china",
  world: "market",
  role: "logistics",
  preview: true,
} as const;
const character: LifeCharacter = {
  name: "An",
  destination: "china",
  role: "logistics",
  beginning: "arrival",
  goal: "career",
  look: "traveler-male",
};
const profileKey = "lingotrip:life:character:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
function confirmedI08() {
  const before: MarketAppointmentInput = {
    scope: marketScope,
    clock: createLifeClock(1440 + 700),
    memory: {
      id: "market-first-paid-handoff",
      npc: "sun",
      firstWorkDay: 1,
      relationship: "work-acquaintance",
    },
    record: null,
  };
  const scheduled = advanceMarketAppointment(before, {
    type: "accept",
    day: 2,
    slot: 735,
  });
  assert.ok(scheduled);
  const met = advanceMarketAppointment(
    {
      ...before,
      clock: createLifeClock(1440 + 735),
      record: scheduled,
      player: marketAppointment.player,
      actor: {
        id: "sun",
        world: "market",
        at: marketAppointment.actor,
        settled: true,
      },
    },
    { type: "meet", day: 2, expectedSlot: 735 },
  );
  assert.ok(met?.stage === "met");
  return { scheduled, met };
}

function fixtureRead() {
  const data = new Map<string, string>();
  const storage = { getItem: (key: string) => data.get(key) ?? null };
  function wallet(inventory: InventoryState) {
    data.set(
      walletKey,
      JSON.stringify({ version: 1, destination: "china", inventory }),
    );
  }
  function clock(elapsed: number) {
    data.set(
      clockKey,
      JSON.stringify({
        version: 1,
        destination: "china",
        clock: createLifeClock(elapsed),
      }),
    );
  }
  function wage(amountFen = 600, day = 1) {
    const posted = postLifeWalletEntry("china", emptyLifeWallet(), {
      kind: "wage",
      shiftId: `logistics-day-${day}`,
      amountFen,
    });
    assert.ok(posted.ok);
    wallet(posted.state);
  }
  return { data, storage, wallet, clock, wage };
}

test("same-day validated logistics wages count immediately, not future, weekend, or wrong-amount receipts", () => {
  const { storage, wage, clock } = fixtureRead();
  wage();
  clock(479);
  assert.equal(readLifeStoryEvidence(character, storage).logisticsPaid, false);
  clock(480);
  assert.equal(readLifeStoryEvidence(character, storage).logisticsPaid, true);
  assert.equal(
    readLifeStoryEvidence({ ...character, role: "office" }, storage)
      .logisticsPaid,
    false,
  );
  wage(601);
  assert.equal(readLifeStoryEvidence(character, storage).logisticsPaid, false);
  wage(600, 6);
  clock(5 * 1440 + 480);
  assert.equal(readLifeStoryEvidence(character, storage).logisticsPaid, false);
});

test("day-one H04 without a clock record uses the same default as the shift", () => {
  const { data, storage, wage } = fixtureRead();
  wage();
  assert.equal(data.has(clockKey), false);
  assert.equal(readLifeStoryEvidence(character, storage).logisticsPaid, true);
  assert.equal(data.has(clockKey), false);
  data.set(clockKey, "unreadable");
  assert.equal(readLifeStoryEvidence(character, storage).logisticsPaid, false);
});

test("only completed, actual I08 appointments count, not offers or future forged occurrence", () => {
  const { data, storage, wage, clock } = fixtureRead();
  const { scheduled, met } = confirmedI08();
  wage();
  clock(1440 + 735);
  data.set(marketAppointmentKey, JSON.stringify(scheduled));
  assert.equal(readLifeStoryEvidence(character, storage).marketMet, false);
  data.set(marketAppointmentKey, JSON.stringify(met));
  clock(1440 + 734);
  assert.equal(readLifeStoryEvidence(character, storage).marketMet, false);
  clock(1440 + 735);
  assert.equal(readLifeStoryEvidence(character, storage).marketMet, true);
  wage(599);
  assert.equal(readLifeStoryEvidence(character, storage).marketMet, false);
});

test("completed office followups must have both their actual data and role prerequisites", () => {
  const { data, storage } = fixtureRead();
  const office = { ...character, role: "office" as const };
  data.set(
    officeShiftStorageKey,
    JSON.stringify({ version: 1, stage: "booked" }),
  );
  data.set(
    officeConflictKey,
    JSON.stringify({
      version: 1,
      progress: { stage: "completed", branch: "change-room" },
    }),
  );
  data.set(
    lifeOfficeFriendshipKey,
    JSON.stringify({ version: 1, revision: 3, state: "completed" }),
  );
  const pending = readLifeStoryEvidence(office, storage);
  assert.equal(pending.officeReported, false);
  assert.equal(pending.officeConflict, false);
  assert.equal(pending.officeHelped, false);
  data.set(
    officeShiftStorageKey,
    JSON.stringify({ version: 1, stage: "completed" }),
  );
  data.set(
    profileKey,
    JSON.stringify({ version: 1, revision: 1, character: office }),
  );
  const earned = readLifeStoryEvidence(office, storage);
  assert.equal(earned.officeReported, true);
  assert.equal(earned.officeConflict, true);
  assert.equal(earned.officeHelped, true);
  data.set(
    lifeOfficeFriendshipKey,
    JSON.stringify({ version: 1, revision: 1, state: "completed" }),
  );
  assert.equal(readLifeStoryEvidence(office, storage).officeHelped, false);
  assert.equal(readLifeStoryEvidence(character, storage).officeReported, false);
});

test("a served meal survives a next meal prep but does not bypass canonical journal validation", () => {
  const { storage, wallet } = fixtureRead();
  let { state } = groceries();
  const base = state.applied.length;
  for (const action of ["prep", "cook", "serve", "eat", "clean"] as const) {
    const result = advanceLifeHomeMeal(home, state, order(state, base, action));
    assert.ok(result.ok);
    state = result.state;
    wallet(state);
    assert.equal(
      readLifeStoryEvidence(character, storage).mealCooked,
      ["serve", "eat", "clean"].includes(action),
    );
  }
  const second = advanceLifeHomeMeal(
    home,
    state,
    order(state, state.applied.length, "prep"),
  );
  assert.ok(second.ok);
  wallet(second.state);
  assert.equal(readLifeStoryEvidence(character, storage).mealCooked, true);
  wallet({
    ...second.state,
    applied: second.state.applied.filter((id) => !id.endsWith("-serve")),
  });
  assert.equal(readLifeStoryEvidence(character, storage).mealCooked, false);
});

test("story is read-only and cross-tab synchronization only matches supported keys", () => {
  const { data, storage, wage, clock } = fixtureRead();
  wage();
  clock(480);
  const snapshot = [...data.entries()];
  readLifeStoryEvidence(character, storage);
  assert.deepEqual([...data.entries()], snapshot);
  assert.equal(
    readLifeStoryEvidence({ ...character, destination: "uk" }, storage)
      .logisticsPaid,
    false,
  );
  for (const key of [
    null,
    profileKey,
    walletKey,
    clockKey,
    marketAppointmentKey,
    officeShiftStorageKey,
    officeConflictKey,
    lifeOfficeFriendshipKey,
  ]) {
    assert.equal(isLifeStoryEvidenceKey(key), true);
  }
  for (const key of [
    "lingotrip:life:wallet:v1:uk",
    "lingotrip:rpg:inventory:beijing:v1",
    "lingotrip:life:character:v1:china-custom",
  ]) {
    assert.equal(isLifeStoryEvidenceKey(key), false);
  }
});

import assert from "node:assert/strict";
import test from "node:test";
import { writeRestaurantInvitation } from "../apps/web/src/life-restaurant-invitation-storage.ts";
import { marketAppointmentKey } from "../apps/web/src/life-market-appointment-storage.ts";
import { lifeRestaurantCompanionSeat } from "../apps/web/src/life-restaurant-companion-layout.ts";
import type { LifeRestaurantCompanionPresence } from "../apps/web/src/life-restaurant-companion-memory.ts";
import {
  lifeRestaurantSplitKey,
  restaurantSplitLines,
} from "../apps/web/src/life-restaurant-split.ts";
import {
  readRestaurantSplitDecision,
  readRestaurantSplitOffer,
  readRestaurantSplitReceipt,
  writeRestaurantSplitDecision,
} from "../apps/web/src/life-restaurant-split-storage.ts";
import {
  advanceLifeRestaurantVisit,
  createLifeRestaurantVisit,
  inspectLifeRestaurantSettlement,
  lifeRestaurantDiningScope,
  lifeRestaurantDiningStorageKey,
} from "../apps/web/src/life-restaurant-dining.ts";
import { restaurantMealMenu } from "../apps/web/src/restaurant-meal.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  advanceMarketAppointment,
  marketAppointment,
  type MarketAppointmentInput,
} from "../packages/core/life-market-appointment.ts";
import {
  advanceLifeRestaurantInvitation,
  readLifeRestaurantInvitation,
  restaurantInvitation,
} from "../packages/core/life-restaurant-invitation.ts";
import { postLifeWalletEntry } from "../packages/core/life-wallet.ts";

const invitationKey = "lingotrip:life:event:v1:china:sun-restaurant-invitation";
const clockKey = "lingotrip:life:clock:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const travelKey = "lingotrip:rpg:inventory:beijing:v1";
const market = {
  mode: "life",
  destination: "china",
  world: "market",
  role: "logistics",
  preview: true,
} as const;
const dining = { ...market, world: "restaurant" } as const;
const visitId = "01234567-8901-4123-abcd-1234567890ab";
const live: LifeRestaurantCompanionPresence = {
  npcId: "sun",
  playerSeatId: lifeRestaurantCompanionSeat.playerSeatId,
  companionSeatId: lifeRestaurantCompanionSeat.id,
  sceneEpoch: 9,
  paired: true,
};
const underlyingWallet: InventoryState = {
  version: 1,
  journey: "beijing",
  openingFen: 0,
  fen: 4000,
  applied: ["life-wage-logistics-day-1", "life-wage-fixture"],
  wallet: [
    { id: "life-wage-logistics-day-1", deltaFen: 600, afterFen: 600 },
    { id: "life-wage-fixture", deltaFen: 3400, afterFen: 4000 },
  ],
  lines: [],
};
const elapsedDayTwo = (minute: number) => createLifeClock(1440 + minute);
const encodeWallet = (inventory: InventoryState) =>
  JSON.stringify({ version: 1, destination: "china", inventory });
const encodeClock = (elapsed: number) =>
  JSON.stringify({
    version: 1,
    destination: "china",
    clock: createLifeClock(elapsed),
  });
function fixture() {
  const source: MarketAppointmentInput = {
    scope: market,
    memory: {
      id: "market-first-paid-handoff",
      npc: "sun",
      firstWorkDay: 1,
      relationship: "work-acquaintance",
    },
    clock: elapsedDayTwo(700),
    record: null,
  };
  const scheduled = advanceMarketAppointment(source, {
    type: "accept",
    day: 2,
    slot: 735,
  });
  assert.ok(scheduled);
  const met = advanceMarketAppointment(
    {
      ...source,
      clock: elapsedDayTwo(735),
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
  const afterMeeting = { ...source, clock: elapsedDayTwo(740), record: met };
  const inviteOffer = readLifeRestaurantInvitation(market, afterMeeting, null);
  assert.ok(inviteOffer.state === "offered");
  const invitation = advanceLifeRestaurantInvitation(
    market,
    afterMeeting,
    null,
    { type: "accept", offer: inviteOffer.offer },
    true,
  );
  assert.ok(invitation);
  const seat = lifeRestaurantCompanionSeat.playerSeatId;
  let visit = createLifeRestaurantVisit(
    lifeRestaurantDiningScope,
    seat,
    visitId,
  );
  assert.ok(visit);
  const visits = [visit];
  for (const action of [
    { type: "call-server" },
    { type: "order", dishId: "dumplings" },
    { type: "serve" },
    { type: "eat" },
    { type: "request-bill" },
  ]) {
    visit = advanceLifeRestaurantVisit(
      lifeRestaurantDiningScope,
      visit,
      action,
    );
    assert.ok(visit);
    visits.push(visit);
  }
  const bill = visits[5];
  const expense = postLifeWalletEntry("china", underlyingWallet, {
    kind: "expense",
    expenseId: `dining-${visitId}`,
    amountFen: restaurantMealMenu.dumplings.amountFen,
  });
  assert.ok(expense.ok);
  const paid = inspectLifeRestaurantSettlement(
    lifeRestaurantDiningScope,
    bill,
    expense.state,
  );
  assert.ok(paid.state === "recoverable");
  const records = new Map([
    [clockKey, encodeClock(1440 + restaurantInvitation.startsAt)],
    [walletKey, encodeWallet(underlyingWallet)],
    [invitationKey, JSON.stringify(invitation)],
    [marketAppointmentKey, JSON.stringify(met)],
    [lifeRestaurantDiningStorageKey, JSON.stringify(bill)],
    [travelKey, '{"unchanged":"Travel"}'],
  ]);
  const writes: string[] = [];
  const storage = {
    getItem: (key: string) => records.get(key) ?? null,
    setItem(key: string, raw: string) {
      writes.push(key);
      records.set(key, raw);
    },
  };
  const queue = new Map<string, Promise<unknown>>();
  const locks = {
    request(key: string, task: (lock: unknown) => unknown) {
      const result = (queue.get(key) ?? Promise.resolve())
        .catch(() => undefined)
        .then(() => task(undefined));
      queue.set(key, result);
      return result;
    },
  } as Pick<LockManager, "request">;
  const offer = (
    getPresence: () => LifeRestaurantCompanionPresence | undefined = () => live,
  ) => readRestaurantSplitOffer(dining, storage, getPresence);
  const write = (
    choice: Parameters<typeof writeRestaurantSplitDecision>[1],
    getPresence: () => LifeRestaurantCompanionPresence | undefined = () => live,
  ) =>
    writeRestaurantSplitDecision(dining, choice, storage, locks, getPresence);
  const payFixture = () => {
    records.set(walletKey, encodeWallet(expense.state));
    records.set(lifeRestaurantDiningStorageKey, JSON.stringify(paid.visit));
  };
  return {
    records,
    storage,
    locks,
    writes,
    offer,
    write,
    payFixture,
    invitation,
  };
}

test("offering does not record a decision; concurrent consent stores one agreement while preserving all other saves", async () => {
  const f = fixture();
  const before = new Map(f.records);
  const offer = f.offer();
  assert.ok(offer);
  assert.equal(offer.stage, "offered");
  assert.equal(
    readRestaurantSplitDecision(dining, f.storage, () => live),
    undefined,
  );
  assert.deepEqual(f.records, before);
  const [one, repeat] = await Promise.all([
    f.write({ offer, decision: "accept" }),
    f.write({ offer, decision: "accept" }),
  ]);
  assert.ok(one.state === "saved");
  assert.equal(one.record.stage, "agreed");
  assert.equal(repeat.state, "changed");
  assert.deepEqual(
    readRestaurantSplitDecision(dining, f.storage, () => live),
    one.record,
  );
  assert.equal(readRestaurantSplitReceipt(dining, f.storage), undefined);
  const lines = restaurantSplitLines(one.record);
  assert.ok(lines);
  assert.equal(lines.amountDueFen, restaurantMealMenu.dumplings.amountFen);
  assert.equal(
    lines.totalFen,
    lines.amountDueFen + restaurantMealMenu.beefNoodles.amountFen,
  );
  assert.deepEqual(f.writes, [lifeRestaurantSplitKey]);
  assert.deepEqual(
    new Map([...f.records].filter(([key]) => key !== lifeRestaurantSplitKey)),
    before,
  );
});

test("a refusal does not debit any wallet or produce a split receipt after solo payment", async () => {
  const f = fixture();
  const offer = f.offer();
  assert.ok(offer);
  const oldWallet = f.records.get(walletKey);
  const answer = await f.write({ offer, decision: "decline" });
  assert.ok(answer.state === "saved");
  assert.equal(answer.record.stage, "declined");
  assert.equal(f.records.get(walletKey), oldWallet);
  assert.equal((await f.write({ offer, decision: "accept" })).state, "changed");
  f.payFixture();
  assert.equal(readRestaurantSplitReceipt(dining, f.storage), undefined);
  assert.deepEqual(f.writes, [lifeRestaurantSplitKey]);
});

test("wrong map, mismatched player dish, absent pair and expired live decision cannot record consent", async () => {
  const f = fixture();
  const offer = f.offer();
  assert.ok(offer);
  for (const saved of [
    await f.write({
      offer: { ...offer, playerDishId: "beefNoodles" },
      decision: "accept",
    }),
    await f.write({ offer, decision: "accept" }, () => undefined),
    await f.write({ offer, decision: "accept" }, () => ({
      ...live,
      sceneEpoch: live.sceneEpoch + 1,
    })),
    await writeRestaurantSplitDecision(
      market,
      { offer, decision: "accept" },
      f.storage,
      f.locks,
      () => live,
    ),
  ])
    assert.notEqual(saved.state, "saved");
  f.records.set(clockKey, encodeClock(1440 + restaurantInvitation.endsAt));
  assert.equal(f.offer(), undefined);
  assert.notEqual(
    (await f.write({ offer, decision: "accept" })).state,
    "saved",
  );
  assert.deepEqual(f.writes, []);
});

test("a paid split receipt remains verifiable after the invitation window, but no new choice can modify it", async () => {
  const f = fixture();
  const offer = f.offer();
  assert.ok(offer);
  const agreement = await f.write({ offer, decision: "accept" });
  assert.ok(agreement.state === "saved");
  f.payFixture();
  const original = readRestaurantSplitReceipt(dining, f.storage);
  assert.ok(original);
  assert.equal(f.offer(), undefined);
  assert.notEqual(
    (await f.write({ offer, decision: "decline" })).state,
    "saved",
  );
  f.records.set(clockKey, encodeClock(2880 + 700));
  assert.deepEqual(readRestaurantSplitReceipt(dining, f.storage), original);
  f.records.set(walletKey, encodeWallet(underlyingWallet));
  assert.equal(readRestaurantSplitReceipt(dining, f.storage), undefined);
  assert.deepEqual(f.writes, [lifeRestaurantSplitKey]);
});

test("an unanswered offer cannot be accepted after the ordinary bill is paid", async () => {
  const f = fixture();
  const offer = f.offer();
  assert.ok(offer);
  f.payFixture();
  const afterPayment = new Map(f.records);
  const response = await f.write({ offer, decision: "accept" });
  assert.notEqual(response.state, "saved");
  assert.equal(readRestaurantSplitReceipt(dining, f.storage), undefined);
  assert.deepEqual(f.records, afterPayment);
  assert.deepEqual(f.writes, []);
});

test("a real paid split protects its receipt if a later encounter tries to cancel the invitation", async () => {
  const f = fixture();
  const control = fixture();
  const offer = f.offer();
  assert.ok(offer);
  assert.ok((await f.write({ offer, decision: "accept" })).state === "saved");
  f.payFixture();
  const { source, day, minuteOfDay } = f.invitation;
  const cancel = {
    type: "cancel",
    offer: { source, day, minuteOfDay },
  } as const;
  const near = () => ({
    actor: marketAppointment.actor,
    player: marketAppointment.player,
    settled: true,
  });
  assert.ok(
    (
      await writeRestaurantInvitation(
        market,
        cancel,
        control.storage,
        control.locks,
        near,
      )
    ).state === "saved",
  );
  const receipt = readRestaurantSplitReceipt(dining, f.storage);
  assert.ok(receipt);
  assert.deepEqual(
    await writeRestaurantInvitation(market, cancel, f.storage, f.locks, near),
    { state: "changed" },
  );
  assert.deepEqual(readRestaurantSplitReceipt(dining, f.storage), receipt);
  assert.deepEqual(f.writes, [lifeRestaurantSplitKey]);
});

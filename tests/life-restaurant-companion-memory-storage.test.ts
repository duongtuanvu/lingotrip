import assert from "node:assert/strict";
import test from "node:test";
import { marketAppointmentKey } from "../apps/web/src/life-market-appointment-storage.ts";
import { lifeRestaurantCompanionSeat } from "../apps/web/src/life-restaurant-companion-layout.ts";
import { writeRestaurantInvitation } from "../apps/web/src/life-restaurant-invitation-storage.ts";
import {
  answerLifeRestaurantCompanionDialogue,
  companionDinnerDialogue,
  showLifeRestaurantCompanionDialogue,
  type LifeRestaurantCompanionPresence,
} from "../apps/web/src/life-restaurant-companion-memory.ts";
import {
  readRestaurantCompanionMemory,
  writeRestaurantCompanionMemory,
} from "../apps/web/src/life-restaurant-companion-memory-storage.ts";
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

const memoryKey = "lingotrip:life:event:v1:china:sun-shared-dinner";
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
const laterId = "01234567-8901-4123-abcd-1234567890ac";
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
  const offer = readLifeRestaurantInvitation(market, afterMeeting, null);
  assert.ok(offer.state === "offered");
  const invitation = advanceLifeRestaurantInvitation(
    market,
    afterMeeting,
    null,
    { type: "accept", offer: offer.offer },
    true,
  );
  assert.ok(invitation);
  const current = {
    ...afterMeeting,
    clock: elapsedDayTwo(restaurantInvitation.startsAt),
  };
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
  const [served, eaten, bill] = visits.slice(3);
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
  const shown = showLifeRestaurantCompanionDialogue(
    dining,
    current,
    invitation,
    served,
    live,
  );
  assert.ok(shown);
  const answered = answerLifeRestaurantCompanionDialogue(
    dining,
    current,
    invitation,
    eaten,
    live,
    shown,
    companionDinnerDialogue.answerId,
  );
  assert.ok(answered);

  const records = new Map([
    [clockKey, encodeClock(1440 + restaurantInvitation.startsAt)],
    [walletKey, encodeWallet(expense.state)],
    [invitationKey, JSON.stringify(invitation)],
    [marketAppointmentKey, JSON.stringify(met)],
    [lifeRestaurantDiningStorageKey, JSON.stringify(paid.visit)],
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
  const write = (
    getPresence = (): LifeRestaurantCompanionPresence | undefined => live,
  ) =>
    writeRestaurantCompanionMemory(
      dining,
      answered,
      storage,
      locks,
      getPresence,
    );
  return { answered, seat, records, storage, locks, write, writes, invitation };
}

test("simultaneous shared dinner writes persist one fact and preserve every other local record", async () => {
  const f = fixture();
  const before = new Map(f.records);
  const [first, again] = await Promise.all([f.write(), f.write()]);
  assert.ok(first.state === "saved");
  assert.ok(again.state === "unchanged");
  assert.deepEqual(first.record, again.record);
  assert.equal(first.record.id, "shared-dinner-with-sun");
  assert.deepEqual(f.writes, [memoryKey]);
  assert.deepEqual(
    new Map([...f.records].filter(([key]) => key !== memoryKey)),
    before,
  );
});

test("later market read recovers the same fact after a new visit and invitation expiry", async () => {
  const f = fixture();
  const initial = await f.write();
  assert.ok(initial.state === "saved");
  const next = createLifeRestaurantVisit(
    lifeRestaurantDiningScope,
    f.seat,
    laterId,
  );
  assert.ok(next);
  f.records.set(lifeRestaurantDiningStorageKey, JSON.stringify(next));
  f.records.set(clockKey, encodeClock(2880 + 600));
  assert.deepEqual(
    readRestaurantCompanionMemory(market, f.storage),
    initial.record,
  );
  f.records.set(walletKey, encodeWallet(underlyingWallet));
  assert.equal(readRestaurantCompanionMemory(market, f.storage), undefined);
  assert.deepEqual(f.writes, [memoryKey]);
});

test("invalid pairing, an offsite request or lost evidence cannot create the shared dinner fact", async () => {
  const f = fixture();
  assert.notEqual((await f.write(() => undefined)).state, "saved");
  assert.notEqual(
    (await f.write(() => ({ ...live, sceneEpoch: live.sceneEpoch + 1 }))).state,
    "saved",
  );
  assert.notEqual(
    (
      await writeRestaurantCompanionMemory(
        market,
        f.answered,
        f.storage,
        f.locks,
        () => live,
      )
    ).state,
    "saved",
  );
  f.records.set(
    invitationKey,
    JSON.stringify({ ...f.invitation, stage: "cancelled" }),
  );
  assert.notEqual((await f.write()).state, "saved");
  f.records.set(invitationKey, JSON.stringify(f.invitation));
  f.records.set(walletKey, encodeWallet(underlyingWallet));
  assert.notEqual((await f.write()).state, "saved");
  assert.equal(f.records.has(memoryKey), false);
  assert.deepEqual(f.writes, []);
});

test("an otherwise valid cancellation cannot erase the consumed invitation's historical proof", async () => {
  const control = fixture();
  const f = fixture();
  const result = await f.write();
  assert.ok(result.state === "saved");
  const { day, minuteOfDay, source } = f.invitation;
  const cancel = {
    type: "cancel",
    offer: { day, minuteOfDay, source },
  } as const;
  const near = () => ({
    actor: marketAppointment.actor,
    player: marketAppointment.player,
    settled: true,
  });
  const cancelled = await writeRestaurantInvitation(
    market,
    cancel,
    control.storage,
    control.locks,
    near,
  );
  assert.ok(cancelled.state === "saved");
  assert.equal(cancelled.record.stage, "cancelled");

  const invitation = f.records.get(invitationKey);
  assert.deepEqual(
    await writeRestaurantInvitation(market, cancel, f.storage, f.locks, near),
    { state: "changed" },
  );
  assert.equal(f.records.get(invitationKey), invitation);
  assert.deepEqual(
    readRestaurantCompanionMemory(market, f.storage),
    result.record,
  );
  assert.deepEqual(f.writes, [memoryKey]);
});

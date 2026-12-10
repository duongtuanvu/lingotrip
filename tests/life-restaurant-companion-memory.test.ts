import assert from "node:assert/strict";
import test from "node:test";
import {
  answerLifeRestaurantCompanionDialogue,
  companionDinnerDialogue,
  decodeLifeRestaurantCompanionMemory,
  proposeLifeRestaurantCompanionMemory,
  readLifeRestaurantCompanionMemory,
  showLifeRestaurantCompanionDialogue,
  type LifeRestaurantCompanionPresence,
} from "../apps/web/src/life-restaurant-companion-memory.ts";
import {
  advanceLifeRestaurantVisit,
  createLifeRestaurantVisit,
  inspectLifeRestaurantSettlement,
  lifeRestaurantDiningScope,
} from "../apps/web/src/life-restaurant-dining.ts";
import { lifeRestaurantCompanionSeat } from "../apps/web/src/life-restaurant-companion-layout.ts";
import {
  createLifeClock,
  LIFE_MINUTES_PER_DAY,
} from "../packages/core/life-clock.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import { postLifeWalletEntry } from "../packages/core/life-wallet.ts";
import type { MarketAppointmentInput } from "../packages/core/life-market-appointment.ts";
import {
  advanceLifeRestaurantInvitation,
  readLifeRestaurantInvitation,
  restaurantInvitation,
} from "../packages/core/life-restaurant-invitation.ts";
import {
  restaurantMealMenu,
  type RestaurantMealAction,
} from "../apps/web/src/restaurant-meal.ts";

const market = {
  mode: "life",
  destination: "china",
  world: "market",
  role: "logistics",
  preview: true,
};
const dining = { ...market, world: "restaurant" };
const clock = (day: number, minute: number) =>
  createLifeClock((day - 1) * LIFE_MINUTES_PER_DAY + minute);
const present: LifeRestaurantCompanionPresence = {
  npcId: "sun",
  playerSeatId: lifeRestaurantCompanionSeat.playerSeatId,
  companionSeatId: lifeRestaurantCompanionSeat.id,
  sceneEpoch: 9,
  paired: true,
};
const id = "01234567-8901-4123-abcd-1234567890ab";
const alternateId = "01234567-8901-4123-abcd-1234567890ac";
const initial: InventoryState = {
  version: 1,
  journey: "beijing",
  openingFen: 0,
  fen: 3000,
  wallet: [{ id: "life-wage-logistics-day-1", deltaFen: 3000, afterFen: 3000 }],
  applied: ["life-wage-logistics-day-1"],
  lines: [],
};

function appointment(
  minute = restaurantInvitation.startsAt,
  day = 2,
): MarketAppointmentInput {
  return {
    scope: market,
    memory: {
      id: "market-first-paid-handoff",
      npc: "sun",
      firstWorkDay: 1,
      relationship: "work-acquaintance",
    },
    clock: clock(day, minute),
    record: {
      version: 1,
      stage: "met",
      sourceDay: 1,
      day: 2,
      slot: 735,
      rescheduled: false,
    },
  };
}
const optInTime = appointment(740);
const offer = readLifeRestaurantInvitation(market, optInTime, null);
assert.equal(offer.state, "offered");
const invite = advanceLifeRestaurantInvitation(
  market,
  optInTime,
  null,
  { type: "accept", offer: offer.offer },
  true,
)!;
const live = appointment();

function mealSteps(visitId = id) {
  const first = createLifeRestaurantVisit(
    lifeRestaurantDiningScope,
    lifeRestaurantCompanionSeat.playerSeatId,
    visitId,
  )!;
  const steps = [
    { type: "call-server" },
    { type: "order", dishId: "dumplings" },
    { type: "serve" },
    { type: "eat" },
    { type: "request-bill" },
  ] as const satisfies readonly RestaurantMealAction[];
  const chain = [first];
  for (const step of steps)
    chain.push(
      advanceLifeRestaurantVisit(
        lifeRestaurantDiningScope,
        chain.at(-1),
        step,
      )!,
    );
  return { seated: first, served: chain[3], eaten: chain[4], bill: chain[5] };
}
const { seated, served, eaten, bill } = mealSteps();

function pay(
  visit = bill,
  amountFen: number = restaurantMealMenu.dumplings.amountFen,
) {
  const result = postLifeWalletEntry("china", initial, {
    kind: "expense",
    expenseId: `dining-${visit.meal.id}`,
    amountFen,
  });
  assert.ok(result.ok);
  return result.state;
}
const wallet = pay();
const recovered = inspectLifeRestaurantSettlement(
  lifeRestaurantDiningScope,
  bill,
  wallet,
);
assert.equal(recovered.state, "recoverable");
const paid = recovered.visit;
const shown = showLifeRestaurantCompanionDialogue(
  dining,
  live,
  invite,
  served,
  present,
)!;
const answered = answerLifeRestaurantCompanionDialogue(
  dining,
  live,
  invite,
  eaten,
  present,
  shown,
  companionDinnerDialogue.answerId,
)!;

test("show and answer are separate, paired, same-visit actions in an actual arrival window", () => {
  assert.equal(shown.stage, "shown");
  assert.equal(answered.stage, "answered");
  assert.equal(answered.visitId, id);
  for (const phase of [seated, bill, paid])
    assert.equal(
      showLifeRestaurantCompanionDialogue(dining, live, invite, phase, present),
      undefined,
    );
  assert.equal(
    showLifeRestaurantCompanionDialogue(
      dining,
      live,
      invite,
      served,
      undefined,
    ),
    undefined,
  );
  assert.equal(
    showLifeRestaurantCompanionDialogue(
      dining,
      live,
      invite,
      { ...served, seatId: "restaurant-seat-2" },
      present,
    ),
    undefined,
  );
  assert.equal(
    showLifeRestaurantCompanionDialogue(
      dining,
      appointment(1155),
      invite,
      served,
      present,
    ),
    undefined,
  );
  for (const [where, proof, answer] of [
    [present, undefined, companionDinnerDialogue.answerId],
    [{ ...present, sceneEpoch: 10 }, shown, companionDinnerDialogue.answerId],
    [
      present,
      { ...shown, visitId: alternateId },
      companionDinnerDialogue.answerId,
    ],
    [present, shown, "unknown-answer"],
  ] as const) {
    assert.equal(
      answerLifeRestaurantCompanionDialogue(
        dining,
        live,
        invite,
        eaten,
        where,
        proof,
        answer,
      ),
      undefined,
    );
  }
});

test("mere invitation, arrival, a prompt, or pending checkout cannot create a fact", () => {
  for (const [current, purse, proof] of [
    [paid, wallet, undefined],
    [paid, wallet, shown],
    [served, wallet, answered],
    [bill, wallet, answered],
    [paid, initial, answered],
    [paid, pay(bill, 1), answered],
  ])
    assert.equal(
      proposeLifeRestaurantCompanionMemory(
        dining,
        live,
        invite,
        current,
        purse,
        present,
        proof,
        null,
      ),
      undefined,
    );
  assert.equal(
    proposeLifeRestaurantCompanionMemory(
      dining,
      live,
      invite,
      paid,
      wallet,
      undefined,
      answered,
      null,
    ),
    undefined,
  );
  assert.equal(
    proposeLifeRestaurantCompanionMemory(
      dining,
      live,
      invite,
      paid,
      wallet,
      present,
      { ...answered, answerId: "forged" },
      null,
    ),
    undefined,
  );
  assert.equal(
    proposeLifeRestaurantCompanionMemory(
      dining,
      live,
      invite,
      paid,
      wallet,
      present,
      { ...answered, answeredAt: answered.shownAt - 1 },
      null,
    ),
    undefined,
  );
});

test("one valid shared dinner fact has no money effect and repeat recording is idempotent", () => {
  const before = JSON.stringify({ paid, wallet, invite, live });
  const result = proposeLifeRestaurantCompanionMemory(
    dining,
    live,
    invite,
    paid,
    wallet,
    present,
    answered,
    null,
  );
  assert.equal(result?.state, "recorded");
  assert.equal(result.record.id, "shared-dinner-with-sun");
  assert.equal(result.record.npcId, "sun");
  assert.deepEqual(
    decodeLifeRestaurantCompanionMemory(
      JSON.parse(JSON.stringify(result.record)),
    ),
    result.record,
  );
  assert.deepEqual(
    proposeLifeRestaurantCompanionMemory(
      dining,
      live,
      invite,
      paid,
      wallet,
      present,
      answered,
      result.record,
    ),
    { state: "already-recorded", record: result.record },
  );
  assert.equal(JSON.stringify({ paid, wallet, invite, live }), before);
});

test("cannot overwrite existing fact with a different visit, dialogue, or invalid existing record", () => {
  const first = proposeLifeRestaurantCompanionMemory(
    dining,
    live,
    invite,
    paid,
    wallet,
    present,
    answered,
    null,
  )!;
  const other = mealSteps(alternateId);
  const otherWallet = pay(other.bill);
  const settled = inspectLifeRestaurantSettlement(
    lifeRestaurantDiningScope,
    other.bill,
    otherWallet,
  );
  assert.equal(settled.state, "recoverable");
  const otherPrompt = showLifeRestaurantCompanionDialogue(
    dining,
    live,
    invite,
    other.served,
    present,
  )!;
  const otherAnswer = answerLifeRestaurantCompanionDialogue(
    dining,
    live,
    invite,
    other.eaten,
    present,
    otherPrompt,
    companionDinnerDialogue.answerId,
  )!;
  assert.equal(
    proposeLifeRestaurantCompanionMemory(
      dining,
      live,
      invite,
      settled.visit,
      otherWallet,
      present,
      otherAnswer,
      first.record,
    ),
    undefined,
  );
  assert.equal(
    proposeLifeRestaurantCompanionMemory(
      dining,
      live,
      invite,
      paid,
      wallet,
      present,
      answered,
      { ...first.record, version: 99 },
    ),
    undefined,
  );
});

test("later market read uses persisted paid snapshot, authentic I08 identity and stable Life receipt", () => {
  const memory = proposeLifeRestaurantCompanionMemory(
    dining,
    live,
    invite,
    paid,
    wallet,
    present,
    answered,
    null,
  )!.record;
  const nextDay = appointment(480, 3);
  assert.deepEqual(
    readLifeRestaurantCompanionMemory(market, nextDay, invite, wallet, memory),
    memory,
  );
  assert.equal(
    readLifeRestaurantCompanionMemory(market, nextDay, invite, initial, memory),
    undefined,
  );
  assert.equal(
    readLifeRestaurantCompanionMemory(
      market,
      appointment(1100),
      invite,
      wallet,
      memory,
    ),
    undefined,
  );
  const replaced = {
    ...nextDay,
    record: {
      version: 1,
      stage: "met",
      sourceDay: 1,
      day: 2,
      slot: 765,
      rescheduled: true,
    },
  } as const;
  assert.equal(
    readLifeRestaurantCompanionMemory(market, replaced, invite, wallet, memory),
    undefined,
  );
  assert.equal(
    readLifeRestaurantCompanionMemory(
      market,
      nextDay,
      { ...invite, stage: "cancelled" },
      wallet,
      memory,
    ),
    undefined,
  );
});

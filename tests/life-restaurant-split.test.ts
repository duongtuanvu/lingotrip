import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceLifeRestaurantVisit,
  createLifeRestaurantVisit,
  inspectLifeRestaurantSettlement,
  lifeRestaurantDiningScope,
} from "../apps/web/src/life-restaurant-dining.ts";
import {
  decideLifeRestaurantSplit,
  decodeLifeRestaurantSplit,
  offerLifeRestaurantSplit,
  readPaidLifeRestaurantSplit,
  readPendingLifeRestaurantSplit,
  restaurantSplitCompanion,
  restaurantSplitLines,
  type LifeRestaurantSplitContext,
} from "../apps/web/src/life-restaurant-split.ts";
import { lifeRestaurantCompanionSeat } from "../apps/web/src/life-restaurant-companion-layout.ts";
import type { RestaurantMealAction } from "../apps/web/src/restaurant-meal.ts";
import {
  createLifeClock,
  LIFE_MINUTES_PER_DAY,
} from "../packages/core/life-clock.ts";
import type { InventoryState } from "../packages/core/inventory.ts";
import type { MarketAppointmentInput } from "../packages/core/life-market-appointment.ts";
import {
  advanceLifeRestaurantInvitation,
  readLifeRestaurantInvitation,
  restaurantInvitation,
} from "../packages/core/life-restaurant-invitation.ts";
import { postLifeWalletEntry } from "../packages/core/life-wallet.ts";

const market = {
  mode: "life",
  destination: "china",
  world: "market",
  role: "logistics",
  preview: true,
};
const restaurant = { ...market, world: "restaurant" };
const uuid = "01234567-8901-4123-abcd-1234567890ab";
const otherId = "01234567-8901-4123-abcd-1234567890ac";

function appointment(
  minute = restaurantInvitation.startsAt,
): MarketAppointmentInput {
  return {
    scope: market,
    memory: {
      id: "market-first-paid-handoff",
      npc: "sun",
      firstWorkDay: 1,
      relationship: "work-acquaintance",
    },
    clock: createLifeClock(LIFE_MINUTES_PER_DAY + minute),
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
const invitationOffer = readLifeRestaurantInvitation(
  market,
  appointment(740),
  null,
);
assert.equal(invitationOffer.state, "offered");
const invite = advanceLifeRestaurantInvitation(
  market,
  appointment(740),
  null,
  { type: "accept", offer: invitationOffer.offer },
  true,
)!;

function visit(id = uuid, dishId: "dumplings" | "beefNoodles" = "dumplings") {
  let meal = createLifeRestaurantVisit(
    lifeRestaurantDiningScope,
    lifeRestaurantCompanionSeat.playerSeatId,
    id,
  )!;
  const steps = [
    { type: "call-server" },
    { type: "order", dishId },
    { type: "serve" },
    { type: "eat" },
    { type: "request-bill" },
  ] as const satisfies readonly RestaurantMealAction[];
  for (const step of steps)
    meal = advanceLifeRestaurantVisit(lifeRestaurantDiningScope, meal, step)!;
  return meal;
}
const firstBill = visit();
const purse: InventoryState = {
  version: 1,
  journey: "beijing",
  openingFen: 0,
  fen: 5000,
  wallet: [{ id: "life-wage-example", deltaFen: 5000, afterFen: 5000 }],
  applied: ["life-wage-example"],
  lines: [],
};
const pair = {
  npcId: restaurantSplitCompanion.npcId,
  playerSeatId: lifeRestaurantCompanionSeat.playerSeatId,
  companionSeatId: lifeRestaurantCompanionSeat.id,
  sceneEpoch: 20,
  paired: true,
} as const;
const current: LifeRestaurantSplitContext = {
  scope: restaurant,
  appointment: appointment(),
  invitation: invite,
  visit: firstBill,
  wallet: purse,
  presence: pair,
};
const shown = offerLifeRestaurantSplit(current)!;

function pay(amountFen: number) {
  const paid = postLifeWalletEntry("china", purse, {
    kind: "expense",
    expenseId: `dining-${uuid}`,
    amountFen,
  });
  assert.ok(paid.ok);
  return paid.state;
}

test("offers two canonical menu lines only while genuinely paired and unpaid", () => {
  assert.equal(shown.stage, "offered");
  assert.equal(shown.visitId, uuid);
  assert.equal(shown.dialogueId, restaurantSplitCompanion.dialogueId);
  const amounts = restaurantSplitLines(shown)!;
  assert.equal(amounts.player.amountFen, 1800);
  assert.equal(amounts.companion.amountFen, 2400);
  assert.equal(amounts.totalFen, 4200);
  assert.equal(amounts.amountDueFen, 1800);
  const second = offerLifeRestaurantSplit({
    ...current,
    visit: visit(otherId, "beefNoodles"),
  })!;
  assert.equal(restaurantSplitLines(second)?.totalFen, 4800);
  assert.equal(restaurantSplitLines(second)?.amountDueFen, 2400);
  for (const bad of [
    { ...current, presence: undefined },
    { ...current, appointment: appointment(restaurantInvitation.endsAt) },
    { ...current, scope: { ...restaurant, preview: false } },
    { ...current, scope: { ...restaurant, role: "student" } },
    { ...current, scope: { ...restaurant, world: "market" } },
    { ...current, visit: { ...firstBill, seatId: "restaurant-seat-2" } },
    { ...current, wallet: pay(1800) },
    { ...current, wallet: pay(4200) },
    {
      ...current,
      wallet: { ...purse, openingFen: 5000, wallet: [], applied: [] },
    },
  ])
    assert.equal(offerLifeRestaurantSplit(bad), undefined);
});

test("agreement/decline are explicit, immutable decisions and never touch the visit or wallet", () => {
  const snapshot = JSON.stringify(current);
  assert.equal(
    decideLifeRestaurantSplit(current, shown, shown, undefined),
    undefined,
  );
  const accepted = decideLifeRestaurantSplit(
    current,
    shown,
    structuredClone(shown),
    "accept",
  );
  assert.equal(accepted?.stage, "agreed");
  assert.deepEqual(
    decodeLifeRestaurantSplit(JSON.parse(JSON.stringify(accepted))),
    accepted,
  );
  const declined = decideLifeRestaurantSplit(current, shown, shown, "decline");
  assert.equal(declined?.stage, "declined");
  assert.equal(
    decideLifeRestaurantSplit(current, declined, shown, "accept"),
    undefined,
  );
  assert.equal(
    decideLifeRestaurantSplit(current, accepted, shown, "decline"),
    undefined,
  );
  assert.equal(JSON.stringify(current), snapshot);
  assert.equal(
    inspectLifeRestaurantSettlement(lifeRestaurantDiningScope, firstBill, purse)
      .state,
    "due",
  );
});

test("stale dialogs, changed provenance, forged prices and old scenes cannot count as consent", () => {
  assert.equal(
    decideLifeRestaurantSplit(
      { ...current, presence: { ...pair, sceneEpoch: pair.sceneEpoch + 1 } },
      shown,
      shown,
      "accept",
    ),
    undefined,
  );
  assert.equal(
    decideLifeRestaurantSplit(
      { ...current, visit: visit(otherId) },
      shown,
      shown,
      "accept",
    ),
    undefined,
  );
  assert.equal(
    decideLifeRestaurantSplit(
      { ...current, visit: visit(uuid, "beefNoodles") },
      shown,
      shown,
      "accept",
    ),
    undefined,
  );
  assert.equal(
    decideLifeRestaurantSplit(
      {
        ...current,
        invitation: { ...invite, decidedAt: invite.decidedAt + 1 },
      },
      shown,
      shown,
      "accept",
    ),
    undefined,
  );
  for (const bad of [
    { ...shown, sceneEpoch: -1 },
    { ...shown, dialogueId: "wrong" },
    { ...shown, totalFen: 1 },
    { ...shown, decidedAt: shown.offeredAt },
    { ...shown, stage: "agreed", decidedAt: shown.offeredAt - 1 },
  ]) {
    assert.equal(decodeLifeRestaurantSplit(bad), undefined);
    assert.equal(
      decideLifeRestaurantSplit(current, shown, bad, "accept"),
      undefined,
    );
  }
  const reloaded = {
    ...current,
    presence: { ...pair, sceneEpoch: pair.sceneEpoch + 1 },
  };
  const agreed = decideLifeRestaurantSplit(current, shown, shown, "accept");
  assert.equal(readPendingLifeRestaurantSplit(reloaded, shown), undefined);
  assert.deepEqual(readPendingLifeRestaurantSplit(reloaded, agreed), agreed);
});

test("paid breakdown is historical metadata backed by one exact Life receipt, never a second debit", () => {
  const agreed = decideLifeRestaurantSplit(current, shown, shown, "accept");
  const declined = decideLifeRestaurantSplit(current, shown, shown, "decline");
  const wallet = pay(1800);
  const canonical = inspectLifeRestaurantSettlement(
    lifeRestaurantDiningScope,
    firstBill,
    wallet,
  );
  assert.equal(canonical.state, "recoverable");
  const paid = canonical.visit;
  const snapshot = JSON.stringify({ paid, wallet });
  const historical: LifeRestaurantSplitContext = {
    ...current,
    visit: paid,
    wallet,
    appointment: appointment(restaurantInvitation.endsAt + 1),
    presence: undefined,
  };
  assert.deepEqual(readPaidLifeRestaurantSplit(historical, agreed), agreed);
  assert.equal(readPaidLifeRestaurantSplit(historical, declined), undefined);
  assert.equal(readPaidLifeRestaurantSplit(historical, shown), undefined);
  assert.equal(
    readPaidLifeRestaurantSplit({ ...historical, visit: firstBill }, agreed),
    undefined,
  );
  assert.equal(
    readPaidLifeRestaurantSplit({ ...historical, wallet: purse }, agreed),
    undefined,
  );
  assert.equal(
    readPaidLifeRestaurantSplit({ ...historical, wallet: pay(4200) }, agreed),
    undefined,
  );
  assert.equal(JSON.stringify({ paid, wallet }), snapshot);
  assert.equal(wallet.wallet.length, purse.wallet.length + 1);
  assert.equal(wallet.fen, 3200);
});

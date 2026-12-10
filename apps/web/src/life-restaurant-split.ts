import {
  decodeLifeClock,
  LIFE_MINUTES_PER_DAY,
} from "../../../packages/core/life-clock.ts";
import type { MarketAppointmentInput } from "../../../packages/core/life-market-appointment.ts";
import {
  decodeLifeRestaurantInvitation,
  readLifeRestaurantInvitation,
  restaurantInvitation,
  type RestaurantInvitationRecord,
  type RestaurantInvitationScope,
} from "../../../packages/core/life-restaurant-invitation.ts";
import { lifeRestaurantCompanionSeat } from "./life-restaurant-companion-layout.ts";
import type { LifeRestaurantCompanionPresence } from "./life-restaurant-companion-memory.ts";
import {
  inspectLifeRestaurantSettlement,
  lifeRestaurantDiningScope,
  readLifeRestaurantVisit,
} from "./life-restaurant-dining.ts";
import {
  isRestaurantMealPaymentId,
  restaurantMealMenu,
  type RestaurantDishId,
} from "./restaurant-meal.ts";

export const lifeRestaurantSplitKey =
  "lingotrip:life:restaurant-split-v1:china";

export const restaurantSplitCompanion = Object.freeze({
  npcId: restaurantInvitation.npc,
  name: "Tôn Mỹ",
  dishId: "beefNoodles",
  dialogueId: "sun-restaurant-split-by-item-v1",
  zh: "我点一碗牛肉面。我们各付各的，可以吗？",
  pinyin: "Wǒ diǎn yì wǎn niúròu miàn. Wǒmen gè fù gè de, kěyǐ ma?",
  vi: "Tôi gọi một bát mì bò. Chúng ta trả riêng phần của mỗi người, được không?",
} as const);

export type LifeRestaurantSplitContext = Readonly<{
  scope: RestaurantInvitationScope;
  appointment: MarketAppointmentInput | undefined;
  invitation: unknown;
  visit: unknown;
  wallet: unknown;
  presence?: LifeRestaurantCompanionPresence;
}>;

type SplitFields = Readonly<{
  version: 1;
  dialogueId: typeof restaurantSplitCompanion.dialogueId;
  visitId: string;
  playerDishId: RestaurantDishId;
  invitation: RestaurantInvitationRecord;
  sceneEpoch: number;
  offeredAt: number;
}>;
export type LifeRestaurantSplitOffer = SplitFields & {
  readonly stage: "offered";
};
export type LifeRestaurantSplitDecision = SplitFields & {
  readonly stage: "agreed" | "declined";
  readonly decidedAt: number;
};
export type LifeRestaurantSplit =
  | LifeRestaurantSplitOffer
  | LifeRestaurantSplitDecision;

function record(raw: unknown): Record<string, unknown> | undefined {
  return raw && typeof raw === "object" && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : undefined;
}

function exactKeys(row: Record<string, unknown>, keys: readonly string[]) {
  return (
    Object.keys(row).length === keys.length &&
    keys.every((key) => Object.hasOwn(row, key))
  );
}

function integer(raw: unknown): raw is number {
  return typeof raw === "number" && Number.isSafeInteger(raw) && raw >= 0;
}

function sameInvitation(
  a: RestaurantInvitationRecord,
  b: RestaurantInvitationRecord,
) {
  return (
    a.day === b.day &&
    a.minuteOfDay === b.minuteOfDay &&
    a.stage === b.stage &&
    a.decidedAt === b.decidedAt &&
    a.source.sourceDay === b.source.sourceDay &&
    a.source.day === b.source.day &&
    a.source.slot === b.source.slot &&
    a.source.rescheduled === b.source.rescheduled
  );
}

function inWindow(minute: number, invitation: RestaurantInvitationRecord) {
  const start = (invitation.day - 1) * LIFE_MINUTES_PER_DAY;
  return (
    minute >= start + invitation.minuteOfDay &&
    minute < start + restaurantInvitation.endsAt
  );
}

export function decodeLifeRestaurantSplit(
  raw: unknown,
): LifeRestaurantSplit | undefined {
  const row = record(raw);
  if (!row) return;
  const keys = [
    "version",
    "dialogueId",
    "visitId",
    "playerDishId",
    "invitation",
    "sceneEpoch",
    "offeredAt",
    "stage",
  ];
  if (
    (row.stage !== "offered" &&
      row.stage !== "agreed" &&
      row.stage !== "declined") ||
    !exactKeys(row, row.stage === "offered" ? keys : [...keys, "decidedAt"]) ||
    row.version !== 1 ||
    row.dialogueId !== restaurantSplitCompanion.dialogueId ||
    typeof row.visitId !== "string" ||
    !isRestaurantMealPaymentId("restaurant-meal-" + row.visitId) ||
    typeof row.playerDishId !== "string" ||
    !Object.hasOwn(restaurantMealMenu, row.playerDishId) ||
    !integer(row.sceneEpoch) ||
    !integer(row.offeredAt)
  )
    return;
  const invitation = decodeLifeRestaurantInvitation(row.invitation);
  if (
    invitation?.stage !== "planned" ||
    row.offeredAt < invitation.decidedAt ||
    !inWindow(row.offeredAt, invitation)
  )
    return;
  const base = {
    version: 1 as const,
    dialogueId: restaurantSplitCompanion.dialogueId,
    visitId: row.visitId,
    playerDishId: row.playerDishId as RestaurantDishId,
    invitation,
    sceneEpoch: row.sceneEpoch,
    offeredAt: row.offeredAt,
  };
  if (row.stage === "offered") return { ...base, stage: "offered" };
  if (
    !integer(row.decidedAt) ||
    row.decidedAt < row.offeredAt ||
    !inWindow(row.decidedAt, invitation)
  )
    return;
  return { ...base, stage: row.stage, decidedAt: row.decidedAt };
}

function origin(ctx: LifeRestaurantSplitContext) {
  if (ctx.scope.world !== lifeRestaurantDiningScope.world) return;
  const visit = readLifeRestaurantVisit(lifeRestaurantDiningScope, ctx.visit);
  const clock = decodeLifeClock(ctx.appointment?.clock);
  const live = readLifeRestaurantInvitation(
    ctx.scope,
    ctx.appointment,
    ctx.invitation,
  );
  if (
    !clock ||
    visit?.seatId !== lifeRestaurantCompanionSeat.playerSeatId ||
    (visit.meal.phase !== "bill" && visit.meal.phase !== "paid") ||
    (live.state !== "arrival" && live.state !== "expired")
  )
    return;
  return {
    visit,
    meal: visit.meal,
    minute: clock.elapsedMinutes,
    invitation: live.record,
    stage: live.state,
  };
}

function due(ctx: LifeRestaurantSplitContext) {
  const data = origin(ctx);
  const present = ctx.presence;
  if (
    data?.stage !== "arrival" ||
    data.meal.phase !== "bill" ||
    present?.paired !== true ||
    present.npcId !== restaurantSplitCompanion.npcId ||
    present.playerSeatId !== lifeRestaurantCompanionSeat.playerSeatId ||
    present.companionSeatId !== lifeRestaurantCompanionSeat.id ||
    !integer(present.sceneEpoch) ||
    inspectLifeRestaurantSettlement(
      lifeRestaurantDiningScope,
      data.visit,
      ctx.wallet,
    ).state !== "due"
  )
    return;
  return { ...data, sceneEpoch: present.sceneEpoch };
}

/** Call only while displaying Tôn Mỹ's authored offer at her paired table. */
export function offerLifeRestaurantSplit(
  ctx: LifeRestaurantSplitContext,
): LifeRestaurantSplitOffer | undefined {
  const live = due(ctx);
  if (!live) return;
  return {
    version: 1,
    stage: "offered",
    dialogueId: restaurantSplitCompanion.dialogueId,
    visitId: live.meal.id,
    playerDishId: live.meal.dishId,
    invitation: live.invitation,
    sceneEpoch: live.sceneEpoch,
    offeredAt: live.minute,
  };
}

function sameOffer(a: LifeRestaurantSplitOffer, b: LifeRestaurantSplitOffer) {
  return (
    a.visitId === b.visitId &&
    a.playerDishId === b.playerDishId &&
    a.sceneEpoch === b.sceneEpoch &&
    a.offeredAt === b.offeredAt &&
    sameInvitation(a.invitation, b.invitation)
  );
}

/** Never changes the visit or wallet. The writer must compare against the saved offer under locks. */
export function decideLifeRestaurantSplit(
  ctx: LifeRestaurantSplitContext,
  rawOffer: unknown,
  approvedOffer: unknown,
  decision: unknown,
): LifeRestaurantSplitDecision | undefined {
  const live = due(ctx);
  const saved = decodeLifeRestaurantSplit(rawOffer);
  const approved = decodeLifeRestaurantSplit(approvedOffer);
  if (
    !live ||
    saved?.stage !== "offered" ||
    approved?.stage !== "offered" ||
    (decision !== "accept" && decision !== "decline") ||
    !sameOffer(saved, approved) ||
    saved.visitId !== live.meal.id ||
    saved.playerDishId !== live.meal.dishId ||
    saved.sceneEpoch !== live.sceneEpoch ||
    saved.offeredAt > live.minute ||
    !sameInvitation(saved.invitation, live.invitation)
  )
    return;
  return {
    ...saved,
    stage: decision === "accept" ? "agreed" : "declined",
    decidedAt: live.minute,
  };
}

export function restaurantSplitLines(raw: unknown) {
  const split = decodeLifeRestaurantSplit(raw);
  if (!split) return;
  const player = restaurantMealMenu[split.playerDishId];
  const companion = restaurantMealMenu[restaurantSplitCompanion.dishId];
  return {
    player: {
      dishId: split.playerDishId,
      label: player.vi,
      amountFen: player.amountFen,
    },
    companion: {
      dishId: restaurantSplitCompanion.dishId,
      label: companion.vi,
      amountFen: companion.amountFen,
    },
    totalFen: player.amountFen + companion.amountFen,
    amountDueFen: player.amountFen,
  };
}

/** An agreement is not a receipt. Show the paid breakdown only with the exact canonical Life debit. */
export function readPaidLifeRestaurantSplit(
  ctx: LifeRestaurantSplitContext,
  raw: unknown,
) {
  const live = origin(ctx);
  const split = decodeLifeRestaurantSplit(raw);
  if (
    !live ||
    split?.stage !== "agreed" ||
    live.meal.phase !== "paid" ||
    split.visitId !== live.meal.id ||
    split.playerDishId !== live.meal.dishId ||
    split.decidedAt > live.minute ||
    !sameInvitation(split.invitation, live.invitation) ||
    inspectLifeRestaurantSettlement(
      lifeRestaurantDiningScope,
      live.visit,
      ctx.wallet,
    ).state !== "paid"
  )
    return;
  return split;
}

/** Pending decisions may be shown after a reload; a fresh NPC offer needs the new live scene. */
export function readPendingLifeRestaurantSplit(
  ctx: LifeRestaurantSplitContext,
  raw: unknown,
) {
  const live = due(ctx);
  const split = decodeLifeRestaurantSplit(raw);
  if (
    !live ||
    !split ||
    split.visitId !== live.meal.id ||
    split.playerDishId !== live.meal.dishId ||
    split.offeredAt > live.minute ||
    !sameInvitation(split.invitation, live.invitation) ||
    (split.stage === "offered"
      ? split.sceneEpoch !== live.sceneEpoch
      : split.decidedAt > live.minute)
  )
    return;
  return split;
}

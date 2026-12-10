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
import {
  inspectLifeRestaurantSettlement,
  lifeRestaurantDiningScope,
  readLifeRestaurantVisit,
  type LifeRestaurantVisit,
} from "./life-restaurant-dining.ts";
import { lifeRestaurantCompanionSeat } from "./life-restaurant-companion-layout.ts";

export const companionDinnerDialogue = {
  id: "sun-dinner-talk-v1",
  answerId: "pleasant-dinner",
} as const;
export const restaurantCompanionMemoryKey =
  "lingotrip:life:event:v1:china:sun-shared-dinner";
const factId = "shared-dinner-with-sun";
type Scope = RestaurantInvitationScope;
export type LifeRestaurantCompanionPresence = Readonly<{
  npcId: typeof restaurantInvitation.npc;
  playerSeatId: typeof lifeRestaurantCompanionSeat.playerSeatId;
  companionSeatId: typeof lifeRestaurantCompanionSeat.id;
  sceneEpoch: number;
  paired: true;
}>;
type DialogueFields = Readonly<{
  version: 1;
  dialogueId: typeof companionDinnerDialogue.id;
  visitId: string;
  invitation: RestaurantInvitationRecord;
  sceneEpoch: number;
  shownAt: number;
}>;
export type LifeRestaurantCompanionDialogueProof = DialogueFields &
  (
    | { readonly stage: "shown" }
    | {
        readonly stage: "answered";
        readonly answerId: typeof companionDinnerDialogue.answerId;
        readonly answeredAt: number;
      }
  );
type Answered = Extract<
  LifeRestaurantCompanionDialogueProof,
  { stage: "answered" }
>;
type PaidMeal = Extract<LifeRestaurantVisit["meal"], { dishId: unknown }>;
export type LifeRestaurantCompanionMemory = Readonly<{
  version: 1;
  id: typeof factId;
  npcId: typeof restaurantInvitation.npc;
  paid: LifeRestaurantVisit & { meal: PaidMeal };
  dialogue: Answered;
  completedAt: number;
}>;

function record(raw: unknown): Record<string, unknown> | undefined {
  return raw !== null && typeof raw === "object" && !Array.isArray(raw)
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
function inWindow(minute: number, saved: RestaurantInvitationRecord) {
  const base = (saved.day - 1) * LIFE_MINUTES_PER_DAY;
  return (
    minute >= base + restaurantInvitation.startsAt &&
    minute < base + restaurantInvitation.endsAt
  );
}
function sameInvitation(
  first: RestaurantInvitationRecord,
  second: RestaurantInvitationRecord,
) {
  return (
    first.version === second.version &&
    first.stage === second.stage &&
    first.day === second.day &&
    first.minuteOfDay === second.minuteOfDay &&
    first.decidedAt === second.decidedAt &&
    first.source.day === second.source.day &&
    first.source.sourceDay === second.source.sourceDay &&
    first.source.slot === second.source.slot &&
    first.source.rescheduled === second.source.rescheduled
  );
}
function menuContext(
  scope: Scope,
  appointment: MarketAppointmentInput | undefined,
  invitation: unknown,
  visit: unknown,
  presence: LifeRestaurantCompanionPresence | undefined,
) {
  if (
    scope.world !== restaurantInvitation.restaurant ||
    presence?.paired !== true ||
    presence.npcId !== restaurantInvitation.npc ||
    presence.playerSeatId !== lifeRestaurantCompanionSeat.playerSeatId ||
    presence.companionSeatId !== lifeRestaurantCompanionSeat.id ||
    !integer(presence.sceneEpoch)
  )
    return;
  const arrival = readLifeRestaurantInvitation(scope, appointment, invitation);
  const time = decodeLifeClock(appointment?.clock);
  const dining = readLifeRestaurantVisit(lifeRestaurantDiningScope, visit);
  if (
    arrival.state !== "arrival" ||
    !time ||
    dining?.seatId !== lifeRestaurantCompanionSeat.playerSeatId
  )
    return;
  return {
    dining,
    invitation: arrival.record,
    minute: time.elapsedMinutes,
    sceneEpoch: presence.sceneEpoch,
  };
}
function guestCanTalk(visit: LifeRestaurantVisit) {
  return visit.meal.phase === "served" || visit.meal.phase === "eaten";
}

function decodeDialogue(
  raw: unknown,
): LifeRestaurantCompanionDialogueProof | undefined {
  const row = record(raw);
  if (!row) return;
  const keys = [
    "version",
    "dialogueId",
    "visitId",
    "invitation",
    "sceneEpoch",
    "shownAt",
    "stage",
  ];
  if (
    (row.stage !== "shown" && row.stage !== "answered") ||
    !exactKeys(
      row,
      row.stage === "answered" ? [...keys, "answerId", "answeredAt"] : keys,
    ) ||
    row.version !== 1 ||
    row.dialogueId !== companionDinnerDialogue.id ||
    typeof row.visitId !== "string" ||
    !integer(row.sceneEpoch) ||
    !integer(row.shownAt)
  )
    return;
  const invitation = decodeLifeRestaurantInvitation(row.invitation);
  if (
    invitation?.stage !== "planned" ||
    row.shownAt < invitation.decidedAt ||
    !inWindow(row.shownAt, invitation)
  )
    return;
  const base = {
    version: 1 as const,
    dialogueId: companionDinnerDialogue.id,
    visitId: row.visitId,
    invitation,
    sceneEpoch: row.sceneEpoch,
    shownAt: row.shownAt,
  };
  if (row.stage === "shown") return { ...base, stage: "shown" };
  if (
    row.answerId !== companionDinnerDialogue.answerId ||
    !integer(row.answeredAt) ||
    row.answeredAt < row.shownAt ||
    !inWindow(row.answeredAt, invitation)
  )
    return;
  return {
    ...base,
    stage: "answered",
    answerId: companionDinnerDialogue.answerId,
    answeredAt: row.answeredAt,
  };
}

/** Call only once the actual dialogue is shown to the player at the paired table. */
export function showLifeRestaurantCompanionDialogue(
  scope: Scope,
  appointment: MarketAppointmentInput | undefined,
  invitation: unknown,
  visit: unknown,
  presence: LifeRestaurantCompanionPresence | undefined,
): LifeRestaurantCompanionDialogueProof | undefined {
  const active = menuContext(scope, appointment, invitation, visit, presence);
  if (!active || !guestCanTalk(active.dining)) return;
  return {
    version: 1,
    stage: "shown",
    dialogueId: companionDinnerDialogue.id,
    visitId: active.dining.meal.id,
    invitation: active.invitation,
    sceneEpoch: active.sceneEpoch,
    shownAt: active.minute,
  };
}

/** A displayed prompt cannot be answered at another seat, scene, visit, or time. */
export function answerLifeRestaurantCompanionDialogue(
  scope: Scope,
  appointment: MarketAppointmentInput | undefined,
  invitation: unknown,
  visit: unknown,
  presence: LifeRestaurantCompanionPresence | undefined,
  shown: unknown,
  answerId: unknown,
): Answered | undefined {
  const proof = decodeDialogue(shown);
  const active = menuContext(scope, appointment, invitation, visit, presence);
  if (
    !active ||
    !guestCanTalk(active.dining) ||
    proof?.stage !== "shown" ||
    proof.visitId !== active.dining.meal.id ||
    proof.sceneEpoch !== active.sceneEpoch ||
    proof.shownAt > active.minute ||
    !sameInvitation(proof.invitation, active.invitation) ||
    answerId !== companionDinnerDialogue.answerId
  )
    return;
  return {
    ...proof,
    stage: "answered",
    answerId: companionDinnerDialogue.answerId,
    answeredAt: active.minute,
  };
}

export function decodeLifeRestaurantCompanionMemory(
  raw: unknown,
): LifeRestaurantCompanionMemory | undefined {
  const row = record(raw);
  if (
    !row ||
    !exactKeys(row, [
      "version",
      "id",
      "npcId",
      "paid",
      "dialogue",
      "completedAt",
    ]) ||
    row.version !== 1 ||
    row.id !== factId ||
    row.npcId !== restaurantInvitation.npc ||
    !integer(row.completedAt)
  )
    return;
  const dialogue = decodeDialogue(row.dialogue);
  const paid = readLifeRestaurantVisit(lifeRestaurantDiningScope, row.paid);
  if (
    dialogue?.stage !== "answered" ||
    paid?.meal.phase !== "paid" ||
    paid.seatId !== lifeRestaurantCompanionSeat.playerSeatId ||
    paid.meal.id !== dialogue.visitId ||
    row.completedAt < dialogue.answeredAt ||
    !inWindow(row.completedAt, dialogue.invitation)
  )
    return;
  return {
    version: 1,
    id: factId,
    npcId: restaurantInvitation.npc,
    paid: { ...paid, meal: paid.meal },
    dialogue,
    completedAt: row.completedAt,
  };
}

/** Read the same fact after the visit is replaced, only if the old Life debit still verifies. */
export function readLifeRestaurantCompanionMemory(
  scope: Scope,
  appointment: MarketAppointmentInput | undefined,
  invitation: unknown,
  wallet: unknown,
  raw: unknown,
): LifeRestaurantCompanionMemory | undefined {
  const memory = decodeLifeRestaurantCompanionMemory(raw);
  if (!memory) return;
  const time = decodeLifeClock(appointment?.clock);
  const live = readLifeRestaurantInvitation(scope, appointment, invitation);
  if (
    !time ||
    time.elapsedMinutes < memory.completedAt ||
    (live.state !== "arrival" &&
      live.state !== "planned" &&
      live.state !== "expired") ||
    !sameInvitation(live.record, memory.dialogue.invitation) ||
    inspectLifeRestaurantSettlement(
      lifeRestaurantDiningScope,
      memory.paid,
      wallet,
    ).state !== "paid"
  )
    return;
  return memory;
}

/**
 * Derive one bounded relationship fact, never another payment or an affinity
 * score. Caller rechecks two live seated actors and uses official local saves.
 */
export function proposeLifeRestaurantCompanionMemory(
  scope: Scope,
  appointment: MarketAppointmentInput | undefined,
  invitation: unknown,
  visit: unknown,
  wallet: unknown,
  presence: LifeRestaurantCompanionPresence | undefined,
  answered: unknown,
  existing: unknown,
):
  | {
      state: "recorded" | "already-recorded";
      record: LifeRestaurantCompanionMemory;
    }
  | undefined {
  const active = menuContext(scope, appointment, invitation, visit, presence);
  const dialogue = decodeDialogue(answered);
  if (
    !active ||
    active.dining.meal.phase !== "paid" ||
    dialogue?.stage !== "answered" ||
    dialogue.visitId !== active.dining.meal.id ||
    dialogue.sceneEpoch !== active.sceneEpoch ||
    dialogue.answeredAt > active.minute ||
    !sameInvitation(dialogue.invitation, active.invitation) ||
    inspectLifeRestaurantSettlement(
      lifeRestaurantDiningScope,
      active.dining,
      wallet,
    ).state !== "paid"
  )
    return;
  if (existing !== null) {
    const prior = readLifeRestaurantCompanionMemory(
      scope,
      appointment,
      invitation,
      wallet,
      existing,
    );
    if (
      !prior ||
      prior.paid.meal.id !== active.dining.meal.id ||
      prior.paid.meal.dishId !== active.dining.meal.dishId ||
      prior.dialogue.sceneEpoch !== dialogue.sceneEpoch ||
      prior.dialogue.shownAt !== dialogue.shownAt ||
      prior.dialogue.answeredAt !== dialogue.answeredAt
    )
      return;
    return { state: "already-recorded", record: prior };
  }
  return {
    state: "recorded",
    record: {
      version: 1,
      id: factId,
      npcId: restaurantInvitation.npc,
      paid: { ...active.dining, meal: active.dining.meal },
      dialogue,
      completedAt: active.minute,
    },
  };
}

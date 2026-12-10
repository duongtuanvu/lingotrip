import { nextConversationTurn } from "../language/conversation.ts";
import { hotelConversation } from "../language/hotel-conversation.ts";
import { decodeLifeClock } from "./life-clock.ts";
import { readLifeSchedule } from "./life-schedule.ts";
import type { LifeWalletEntry } from "./life-wallet.ts";

export const lifeHotelTrainingTarget = {
  world: "hotel",
  npc: "wang",
  scenarioId: hotelConversation.id,
} as const;

/** Fictional practice honorarium: 8.00 CNY in the game wallet, not a real wage. */
const trainingFen = 800;

export type LifeHotelTrainingOffer = Readonly<{
  shiftId: string;
  day: number;
  startMinuteOfDay: number;
  amountFen: number;
  scenarioId: typeof hotelConversation.id;
}>;

function isTrainingContext(context: unknown): boolean {
  if (!context || typeof context !== "object" || Array.isArray(context))
    return false;
  const input = context as Record<string, unknown>;
  const required = [
    ["mode", "life"],
    ["destination", "china"],
    ["world", lifeHotelTrainingTarget.world],
    ["npc", lifeHotelTrainingTarget.npc],
    ["role", "hospitality"],
  ] as const;
  return required.every(
    ([key, value]) => Object.hasOwn(input, key) && input[key] === value,
  );
}

/** Check eligibility at the explicit start of a supervised role-play. */
export function getLifeHotelTrainingOffer(
  context: unknown,
  startClock: unknown,
): LifeHotelTrainingOffer | undefined {
  if (!isTrainingContext(context)) return;
  const clock = decodeLifeClock(startClock);
  if (!clock) return;
  const schedule = readLifeSchedule("hospitality", clock);
  if (schedule.dayStatus !== "active" || schedule.today?.kind !== "work")
    return;
  const { day, startMinuteOfDay } = schedule.today;
  return {
    shiftId: `hotel-wang-training-d${day}-s${startMinuteOfDay}`,
    day,
    startMinuteOfDay,
    amountFen: trainingFen,
    scenarioId: lifeHotelTrainingTarget.scenarioId,
  };
}

/**
 * Replay this conversation's actual choices, not an asserted success flag.
 * The occurrence is bound to the shift in which training was accepted.
 * Returning a command has no wallet effects; the caller must request a claim.
 */
export function completeLifeHotelTraining(
  context: unknown,
  startClock: unknown,
  selectedChoiceIds: unknown,
): Extract<LifeWalletEntry, { kind: "wage" }> | undefined {
  const offer = getLifeHotelTrainingOffer(context, startClock);
  const scenario = hotelConversation;
  if (
    !offer ||
    !Array.isArray(selectedChoiceIds) ||
    selectedChoiceIds.length === 0 ||
    selectedChoiceIds.length >= Object.keys(scenario.nodes).length
  )
    return;
  let nodeId: string = scenario.start;
  for (const id of selectedChoiceIds) {
    if (typeof id !== "string") return;
    const choice = nextConversationTurn(scenario, nodeId, id);
    if (!choice) return;
    nodeId = choice.next;
  }
  const terminal = scenario.nodes[nodeId as keyof typeof scenario.nodes];
  if (!terminal || !("outcome" in terminal) || terminal.outcome !== "complete")
    return;
  return {
    kind: "wage",
    shiftId: offer.shiftId,
    amountFen: offer.amountFen,
  };
}

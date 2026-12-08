import { airportConversation } from "./airport-conversation.ts";
import { hotelConversation } from "./hotel-conversation.ts";
import {
  metroConversation,
  restaurantConversation,
  streetConversation,
} from "./city-conversations.ts";
import type { Conversation } from "./conversation.ts";

export const conversationStops: readonly {
  world: string;
  npc: string;
  scenario: Conversation;
  dialogueId?: string;
}[] = [
  {
    world: "pek-arrivals",
    npc: "mei",
    dialogueId: "airport-find-baggage-dialogue",
    scenario: airportConversation,
  },
  { world: "hotel", npc: "wang", scenario: hotelConversation },
  { world: "dongzhimen", npc: "he", scenario: metroConversation },
  { world: "dongcheng", npc: "li", scenario: streetConversation },
  { world: "restaurant", npc: "gao", scenario: restaurantConversation },
];

export function findConversation(
  world: string,
  entity: { id: string; kind: string } | null,
  dialogueId?: string,
): Conversation | undefined {
  if (entity?.kind !== "npc") return;
  return conversationStops.find(
    (stop) =>
      stop.world === world &&
      stop.npc === entity.id &&
      (!stop.dialogueId || stop.dialogueId === dialogueId),
  )?.scenario;
}

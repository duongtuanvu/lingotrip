import { airportConversation } from "./airport-conversation.ts";
import { hotelConversation } from "./hotel-conversation.ts";
import {
  metroConversation,
  restaurantConversation,
  streetConversation,
} from "./city-conversations.ts";
import {
  beihaiConversation,
  convenienceConversation,
  hutongConversation,
  marketConversation,
  palaceConversation,
} from "./visit-conversations.ts";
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
  { world: "convenience", npc: "qiao", scenario: convenienceConversation },
  { world: "market", npc: "sun", scenario: marketConversation },
  { world: "beihai", npc: "marta", scenario: beihaiConversation },
  { world: "palace", npc: "xu", scenario: palaceConversation },
  { world: "hutong", npc: "chen", scenario: hutongConversation },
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

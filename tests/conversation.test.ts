import assert from "node:assert/strict";
import { test } from "node:test";
import { hotelConversation } from "../packages/language/hotel-conversation.ts";
import { airportConversation } from "../packages/language/airport-conversation.ts";
import {
  nextConversationTurn,
  validateConversation,
  type Conversation,
} from "../packages/language/conversation.ts";

test("airport conversation offers two successful routes and a retry", () => {
  assert.deepEqual(validateConversation(airportConversation), []);
  const next = (id: string, choice: string) =>
    nextConversationTurn(airportConversation, id, choice)?.next;
  assert.equal(next("greeting", "buy-ticket"), "ticket-counter");
  assert.equal(next("greeting", "get-bags"), "look-up");
  assert.equal(next("look-up", "check-screen"), "screen");
  assert.equal(next("look-up", "ask-assistance"), "staff");
  assert.equal(next("staff", "ask-assistance"), undefined);
  assert.equal(next("greeting", "ask-assistance"), undefined);
  assert.equal(next("__proto__", "get-bags"), undefined);
});

test("scenario validation rejects broken links, cycles, and unreachable endings", () => {
  const node = airportConversation.nodes.greeting;
  const scenario: Conversation = {
    ...airportConversation,
    nodes: {
      ...airportConversation.nodes,
      greeting: {
        ...node,
        choices: [
          { ...node.choices[0], next: "missing" },
          { ...node.choices[1], next: "greeting" },
        ],
      },
    },
  };
  const errors = validateConversation(scenario);
  assert.ok(errors.includes("Unknown node missing"));
  assert.ok(errors.includes("Cycle at greeting"));
  assert.ok(errors.includes("No successful route"));
  assert.ok(errors.includes("Unreachable node staff"));
});

test("hotel check-in distinguishes a booking from a checkout and lets the learner choose evidence", () => {
  assert.deepEqual(validateConversation(hotelConversation), []);
  const next = (id: string, choice: string) =>
    nextConversationTurn(hotelConversation, id, choice)?.next;
  assert.equal(next("greeting", "checkout"), "wrong-service");
  assert.equal(next("greeting", "reserved"), "confirm-reservation");
  assert.equal(next("confirm-reservation", "by-name"), "name");
  assert.equal(next("confirm-reservation", "by-email"), "email");
});

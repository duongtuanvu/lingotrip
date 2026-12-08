import assert from "node:assert/strict";
import test from "node:test";
import { createJourneySignals } from "../apps/web/src/journey-signals.ts";
import { openAdventureInventory } from "../apps/web/src/experience-inventory.ts";
import { fresh } from "../packages/core/profile.ts";

const position = { x: 7.4, y: 8 };

test("runtime transitions scope the map, stamp move snapshots without emitting per frame, and clean up on dispose", () => {
  const j = createJourneySignals("beijing", "beijing-test");
  j.visit("market", position);
  j.visit("market", position);
  for (let x = 0; x < 200; x++) j.move({ x: 7 + x / 1000, y: 8 });
  assert.equal(j.snapshot().events.sequence, 1);
  assert.equal(j.snapshot().player.position?.x, 7.199);
  j.near({ id: "sun", kind: "npc" });
  j.near({ id: "sun", kind: "npc" });
  j.visit("london-tube", position);
  j.visit("hutong", position);
  assert.deepEqual(
    j.snapshot().events.events.map((e) => [e.type, e.world]),
    [
      ["PLAYER_ENTER_ZONE", "market"],
      ["PLAYER_NEAR_NPC", "market"],
      ["PLAYER_EXIT_ZONE", "market"],
      ["PLAYER_ENTER_ZONE", "hutong"],
    ],
  );
  assert.equal(j.snapshot().world.previous, "market");
  j.dispose();
  j.interact("anything");
  assert.equal(j.snapshot().world.id, undefined);
  assert.equal(j.snapshot().player.position, undefined);
  assert.deepEqual(j.snapshot().events.events, []);
});

test("successful paper-bag transactions publish once from the actual inventory bridge; restores do not replay", () => {
  const j = createJourneySignals("beijing", "market-test");
  j.visit("market", position);
  const local = new Map<string, string>();
  const storage = {
    getItem: (key: string) => local.get(key) ?? null,
    setItem: (key: string, value: string) => local.set(key, value),
  };
  const open = () =>
    openAdventureInventory(
      fresh("market"),
      "beijing",
      storage,
      () => {},
      j.marketAction,
    )!;
  let game = open();
  assert.ok(game.advanceMarket("search"));
  assert.ok(game.advanceMarket("return"));
  assert.equal(game.advanceMarket("return"), false);
  const previous = j.snapshot().events.sequence;
  game = open();
  assert.equal(j.snapshot().events.sequence, previous);
  assert.ok(game.advanceMarket("done"));
  assert.equal(game.advanceMarket("done"), false);
  assert.deepEqual(
    j.snapshot().events.events.map((e) => e.type),
    [
      "PLAYER_ENTER_ZONE",
      "ITEM_DISCOVERED",
      "PLAYER_COLLECT_ITEM",
      "PLAYER_GIVE_ITEM",
    ],
  );
  const give = j.snapshot().events.events.at(-1);
  assert.equal(give?.type, "PLAYER_GIVE_ITEM");
  if (give?.type === "PLAYER_GIVE_ITEM")
    assert.equal(give.payload.npcId, "dyn:market-helper");
});

test("known grades, review edges and completed quests stay separate from unknown wording and other journeys", () => {
  const j = createJourneySignals("beijing", "learning-test");
  const london = createJourneySignals("london", "english-test");
  j.visit("market", position);
  london.visit("london-cafe", position);
  j.answer("unverified", "buy-fruit", "shopping");
  j.answer("wrong", "buy-fruit", "shopping");
  j.answer("correct", "buy-fruit", "shopping");
  j.quest("start", "food-shopping-v1");
  j.quest("complete", "food-shopping-v1");
  j.quest("complete", "food-shopping-v1");
  j.reviews(4);
  j.reviews(4);
  london.marketAction("return", "market-pickup-paper-bag");
  london.quest("start", "food-shopping-v1");
  assert.deepEqual(j.snapshot().learning, { due: 4, correct: 1, wrong: 1 });
  assert.deepEqual(
    j.snapshot().events.events.map((e) => e.type),
    [
      "PLAYER_ENTER_ZONE",
      "PLAYER_WRONG_ANSWER",
      "PLAYER_CORRECT_ANSWER",
      "QUEST_STARTED",
      "QUEST_COMPLETED",
      "LEARNING_REVIEW_DUE",
    ],
  );
  assert.deepEqual(
    london.snapshot().events.events.map((e) => e.type),
    ["PLAYER_ENTER_ZONE"],
  );
  assert.deepEqual(london.snapshot().learning, {
    due: 0,
    correct: 0,
    wrong: 0,
  });
});

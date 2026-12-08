import { experienceOwnsWorld } from "../packages/core/experiences.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { worldById } from "../packages/core/content.ts";
import { conversationStops } from "../packages/language/conversation-registry.ts";
import {
  finishQuestGoal,
  freshQuests,
  nextGoal,
  questPath,
  readQuests,
  routes,
  selectQuest,
} from "../packages/language/quests.ts";

const event = (
  world: string,
  npc: string,
  outcome: "complete" | "retry" = "complete",
) => {
  const stop = conversationStops.find(
    (s) => s.world === world && s.npc === npc,
  );
  assert.ok(stop);
  return { world, npc, scenarioId: stop.scenario.id, outcome };
};

test("three routes reference all ten conversations at real NPCs without duplicating goals", () => {
  const covered = new Set<string>();
  for (const route of routes) {
    for (const goal of route.goals) {
      const key = goal.world + "/" + goal.npc;
      assert.ok(!covered.has(key), key);
      covered.add(key);
      assert.ok(
        worldById
          .get(goal.world)
          ?.entities.some((e) => e.id === goal.npc && e.kind === "npc"),
      );
      assert.ok(event(goal.world, goal.npc).scenarioId);
    }
  }
  assert.equal(routes.length, 3);
  assert.equal(covered.size, 10);
});

test("quest rewards require correct endings in sequence; repeats and unrelated interactions do not count", () => {
  const fresh = freshQuests();
  assert.equal(finishQuestGoal(fresh, event("pek-arrivals", "mei")), undefined);
  let state = selectQuest(fresh, "arrival-v1");
  assert.equal(finishQuestGoal(state, event("hotel", "wang")), undefined);
  assert.equal(
    finishQuestGoal(state, event("pek-arrivals", "mei", "retry")),
    undefined,
  );
  assert.equal(
    finishQuestGoal(state, {
      ...event("pek-arrivals", "mei"),
      scenarioId: "different",
    }),
    undefined,
  );
  const arrived = finishQuestGoal(state, event("pek-arrivals", "mei"));
  assert.ok(arrived && !arrived.reward);
  assert.equal(
    finishQuestGoal(arrived.progress, event("pek-arrivals", "mei")),
    undefined,
  );
  const shopping = selectQuest(arrived.progress, "food-shopping-v1");
  assert.equal(nextGoal(shopping)?.goal.world, "restaurant");
  state = selectQuest(
    readQuests(JSON.parse(JSON.stringify(shopping))),
    "arrival-v1",
  );
  for (const [world, npc] of [
    ["dongzhimen", "he"],
    ["dongcheng", "li"],
  ]) {
    const result = finishQuestGoal(state, event(world, npc));
    assert.ok(result && !result.reward);
    state = result.progress;
  }
  const last = finishQuestGoal(state, event("hotel", "wang"));
  assert.equal(last?.reward, "Lữ khách tự tin");
  assert.ok(last);
  assert.equal(last.progress.active, null);
  assert.equal(last.progress.completed["arrival-v1"], 4);
  assert.equal(selectQuest(last.progress, "arrival-v1"), last.progress);
  assert.equal(
    finishQuestGoal(last.progress, event("hotel", "wang")),
    undefined,
  );
});

test("quest save clamps progress to authored routes and ignores unknown versions", () => {
  assert.deepEqual(readQuests({ version: 7 }), freshQuests());
  assert.deepEqual(
    readQuests({
      version: 1,
      active: "arrival-v1",
      completed: {
        "arrival-v1": 4,
        "food-shopping-v1": -1,
        "city-culture-v1": 1.5,
        unknown: 100,
      },
    }),
    { version: 1, active: null, completed: { "arrival-v1": 4 } },
  );
});

test("quest guides follow directed portal links rather than teleporting", () => {
  assert.deepEqual(
    questPath("courtyard", "hotel").map((p) => p.target),
    ["station", "pek-arrivals", "dongcheng", "hotel"],
  );
  assert.deepEqual(
    questPath("palace", "hutong").map((p) => p.target),
    ["beihai", "dongcheng", "hutong"],
  );
  assert.deepEqual(questPath("london-tube", "pek-arrivals"), []);
  for (const from of [...worldById.keys()].filter((id) =>
    experienceOwnsWorld("beijing", id),
  )) {
    for (const route of routes) {
      for (const goal of route.goals) {
        let cursor = from;
        for (const portal of questPath(from, goal.world)) {
          assert.ok(worldById.get(cursor)?.entities.includes(portal));
          assert.ok(portal.target);
          cursor = portal.target;
        }
        assert.equal(cursor, goal.world);
      }
    }
  }
});

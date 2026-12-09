import assert from "node:assert/strict";
import test from "node:test";
import authored from "../content/quests/beijing/market-directions.json" with { type: "json" };
import { beijingQuestCatalog } from "../apps/web/src/market-quest.ts";
import {
  chooseProceduralQuest,
  playProceduralQuest,
  restoreProceduralQuest,
  type ProceduralQuest,
} from "../packages/core/procedural-quests.ts";
import {
  checkMarketOrderLabel,
  marketOrder,
  marketOrderCandidates,
  marketOrderLabels,
} from "../packages/language/market-order-catalog.ts";
import type { GameEventInput } from "../packages/core/game-events.ts";

type Objective = ProceduralQuest["objectives"][number];
function evidence(step: Objective, index: number): GameEventInput {
  const fields = { id: "audit-" + index, world: step.world, tick: index + 1 };
  const actionId = "audit-action-" + index;
  switch (step.kind) {
    case "interact":
      return {
        ...fields,
        type: "PLAYER_INTERACT",
        payload: { entityId: step.entityId },
      };
    case "answer":
      return {
        ...fields,
        type: "PLAYER_CORRECT_ANSWER",
        payload: {
          exerciseId: step.exerciseId,
          skillId: "audit",
          assisted: false,
        },
      };
    case "enter":
      return {
        ...fields,
        type: "PLAYER_ENTER_ZONE",
        payload: { previousWorld: step.from },
      };
    case "conversation":
      return {
        ...fields,
        type: "NPC_CONVERSATION_COMPLETED",
        payload: { npcId: step.npcId, scenarioId: step.scenarioId },
      };
    case "collect":
      return {
        ...fields,
        type: "PLAYER_COLLECT_ITEM",
        payload: {
          itemId: step.itemId,
          instanceId: step.instanceId,
          count: 1,
          actionId,
        },
      };
    case "give":
      assert.ok(step.npcId);
      return {
        ...fields,
        type: "PLAYER_GIVE_ITEM",
        payload: {
          itemId: step.itemId,
          instanceId: step.instanceId,
          npcId: step.npcId,
          count: 1,
          actionId,
        },
      };
    case "deliver":
      return {
        ...fields,
        type: "PLAYER_GIVE_ITEM",
        payload: {
          itemId: step.itemId,
          npcId: step.npcId,
          count: step.count,
          actionId,
        },
      };
    case "buy":
      return {
        ...fields,
        type: "PLAYER_BUY_ITEM",
        payload: {
          itemId: step.itemId,
          vendorId: step.vendorId,
          count: step.min,
          actionId,
        },
      };
  }
}

test("every authored live quest is admitted exactly once with a unique reward and objective path", () => {
  const ids = beijingQuestCatalog.map((row) => row.id).sort();
  assert.deepEqual(
    ids,
    [...authored, ...marketOrderCandidates].map((row) => row.id).sort(),
  );
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(
    new Set(beijingQuestCatalog.map((row) => row.rewardId)).size,
    ids.length,
  );
  assert.equal(
    new Set(beijingQuestCatalog.map((row) => JSON.stringify(row.objectives)))
      .size,
    ids.length,
  );
});

test("each live catalog route resumes after every step and rejects wrong-world and repeated evidence", () => {
  const session = "live-catalog-audit";
  for (const q of beijingQuestCatalog) {
    let run = playProceduralQuest(q, session);
    for (const [i, step] of q.objectives.entries()) {
      const event = {
        ...evidence(step, i),
        experience: "beijing",
        sequence: i + 1,
        session,
      } as const;
      assert.equal(run.view().rewardId, undefined, q.id);
      assert.equal(run.accept({ ...event, world: "london-cafe" }), false, q.id);
      assert.ok(run.accept(event), q.id);
      const restored = restoreProceduralQuest(q, session, run.snapshot());
      assert.ok(restored, q.id);
      run = restored;
      assert.equal(run.accept(event), false, q.id);
    }
    assert.equal(run.view().rewardId, q.rewardId, q.id);
  }
});

test("seeded sampling covers every live route across its worlds, never recounting a reward", () => {
  const worlds = new Set(beijingQuestCatalog.map((q) => q.objectives[0].world));
  const sampled = new Set<string>();
  for (const world of worlds) {
    const filters = { experience: "beijing", world } as const;
    for (let seed = 0; seed < 2048; seed++) {
      const token = "live-pilot-" + seed;
      const q = chooseProceduralQuest(beijingQuestCatalog, token, filters);
      const reverse = chooseProceduralQuest(
        [...beijingQuestCatalog].reverse(),
        token,
        filters,
      );
      assert.equal(q?.id, reverse?.id);
      assert.ok(q);
      sampled.add(q.id);
      assert.notEqual(
        chooseProceduralQuest(beijingQuestCatalog, token, {
          ...filters,
          claimed: [q.rewardId],
        })?.id,
        q.id,
      );
    }
  }
  assert.equal(sampled.size, beijingQuestCatalog.length);
});

test("135 reachable market orders use distinct product pairs and check both terms before packing", () => {
  const orders = beijingQuestCatalog.filter(
    (quest) => quest.kind === "pack-order",
  );
  assert.equal(orders.length, 135);
  const pairs = new Set<string>();
  const shelfPairs = new Set<string>();
  let incorrectCandidatesTested = 0;
  for (const quest of orders) {
    const [talk, firstShelf, firstTerm, secondShelf, secondTerm, packing] =
      quest.objectives;
    assert.equal(talk.kind, "interact");
    assert.equal(firstShelf.kind, "interact");
    assert.equal(secondShelf.kind, "interact");
    assert.equal(packing.kind, "interact");
    assert.equal(firstTerm.kind, "answer");
    assert.equal(secondTerm.kind, "answer");
    assert.equal(packing.entityId, marketOrder.finish);
    const terms = [firstTerm, secondTerm];
    const labels = terms.map((term) => marketOrderLabels.get(term.exerciseId)!);
    assert.equal(labels[0].point, firstShelf.entityId);
    assert.equal(labels[1].point, secondShelf.entityId);
    assert.notEqual(labels[0].point, labels[1].point, quest.id);
    pairs.add(
      labels
        .map((row) => row.id)
        .sort()
        .join("/"),
    );
    shelfPairs.add(
      labels
        .map((row) => row.point)
        .sort()
        .join("/"),
    );
    const run = playProceduralQuest(quest, "order-matrix");
    for (const [i, step] of quest.objectives.entries()) {
      if (step.kind === "answer") {
        const row = marketOrderLabels.get(step.exerciseId)!;
        for (const option of row.choices) {
          const correct = checkMarketOrderLabel(row.id, option.id);
          assert.equal(correct, option.id === row.id);
          if (correct) continue;
          const rejected = evidence({ ...step, exerciseId: option.id }, i);
          assert.equal(
            run.accept({
              ...rejected,
              experience: "beijing",
              session: "order-matrix",
              sequence: i + 1,
            }),
            false,
            quest.id,
          );
          incorrectCandidatesTested++;
        }
      }
      assert.equal(run.view().rewardId, undefined, quest.id);
      assert.ok(
        run.accept({
          ...evidence(step, i),
          experience: "beijing",
          session: "order-matrix",
          sequence: i + 1,
        }),
        quest.id,
      );
    }
    assert.equal(run.view().rewardId, quest.rewardId);
  }
  assert.equal(pairs.size, 135);
  assert.equal(shelfPairs.size, 15);
  assert.equal(incorrectCandidatesTested, 540);
});

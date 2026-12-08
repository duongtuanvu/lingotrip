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
  assert.deepEqual(ids, authored.map((row) => row.id).sort());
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
    for (let seed = 0; seed < 256; seed++) {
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

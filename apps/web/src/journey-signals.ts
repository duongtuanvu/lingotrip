import {
  experienceOwnsWorld,
  type ExperienceId,
} from "../../../packages/core/experiences.ts";
import {
  gameEventBus,
  type GameEventInput,
} from "../../../packages/core/game-events.ts";
import type { Entity, Point } from "../../../packages/core/world.ts";

type Detail = GameEventInput extends infer I
  ? I extends GameEventInput
    ? Pick<I, "type" | "payload">
    : never
  : never;
import { marketAppleDelivery } from "./market-shop.ts";

type MarketAction = "search" | "return" | "done";
type Evidence = "correct" | "wrong" | "unverified";
const item = "paperBag";
const helper = "dyn:market-helper";

/** Client session only: concise facts for gameplay systems, not analytics. */
export function createJourneySignals(experience: ExperienceId, serial: string) {
  const bus = gameEventBus({ experience, session: serial });
  let world: string | undefined;
  let previous: string | undefined;
  let tick = 0;
  let nearby: string | undefined;
  let position: Point | undefined;
  let due = 0,
    correct = 0,
    wrong = 0;
  let closed = false;

  function emit(detail: Detail, stable?: string) {
    if (closed || !world) return false;
    const stamp = ++tick;
    return (
      bus.publish({
        ...detail,
        id: stable ?? "signal-" + stamp,
        world,
        tick: stamp,
      }) === "accepted"
    );
  }

  return {
    subscribe: bus.subscribeAll,
    visit(next: string, at: Point) {
      if (
        closed ||
        !experienceOwnsWorld(experience, next) ||
        !Number.isFinite(at.x) ||
        !Number.isFinite(at.y)
      )
        return;
      position = { ...at };
      if (world === next) return;
      if (world)
        emit({ type: "PLAYER_EXIT_ZONE", payload: { nextWorld: next } });
      previous = world;
      world = next;
      nearby = undefined;
      emit({
        type: "PLAYER_ENTER_ZONE",
        payload: previous ? { previousWorld: previous } : {},
      });
    },
    move(at: Point) {
      if (!closed && Number.isFinite(at.x) && Number.isFinite(at.y))
        position = { ...at };
    },
    near(entity: Pick<Entity, "id" | "kind"> | undefined) {
      const npc = entity?.kind === "npc" ? entity.id : undefined;
      if (npc && npc !== nearby)
        emit({ type: "PLAYER_NEAR_NPC", payload: { npcId: npc } });
      nearby = npc;
    },
    interact(entityId: string) {
      emit({ type: "PLAYER_INTERACT", payload: { entityId } });
    },
    completeConversation(npcId: string, scenarioId: string) {
      emit({
        type: "NPC_CONVERSATION_COMPLETED",
        payload: { npcId, scenarioId },
      });
    },
    marketBagHandoff(payload: {
      actionId: string;
      instanceId: string;
      npcId: string;
      itemId: string;
      count: number;
    }) {
      if (experience !== "beijing" || world !== "market") return;
      emit({ type: "PLAYER_GIVE_ITEM", payload });
    },
    marketCollect(payload: {
      count: number;
      itemId: string;
      actionId: string;
      instanceId: string;
    }) {
      if (experience !== "beijing" || world !== "market") return;
      // A cancelled quest may be restarted in this same visit. Stock ownership
      // remains idempotent; a new verified interaction can advance the new run.
      emit({ type: "PLAYER_COLLECT_ITEM", payload });
    },
    marketDelivery(actionId: string) {
      const {
        world: destination,
        actionId: expected,
        itemId,
        npcId,
        count,
      } = marketAppleDelivery;
      if (
        experience !== "beijing" ||
        world !== destination ||
        actionId !== expected
      )
        return;
      emit(
        {
          type: "PLAYER_GIVE_ITEM",
          payload: { itemId, npcId, actionId, count },
        },
        actionId,
      );
    },
    marketPurchase(actionId: string, count: number) {
      if (experience !== "beijing" || world !== "market") return;
      emit(
        {
          type: "PLAYER_BUY_ITEM",
          payload: { itemId: "apple", vendorId: "sun", actionId, count },
        },
        actionId,
      );
    },
    marketAction(stage: MarketAction, actionId: string) {
      if (experience !== "beijing" || world !== "market") return;
      if (stage === "search")
        emit({ type: "ITEM_DISCOVERED", payload: { itemId: item } }, actionId);
      else if (stage === "return")
        emit(
          {
            type: "PLAYER_COLLECT_ITEM",
            payload: {
              itemId: item,
              actionId,
              count: 1,
              instanceId: "market-paper-bag",
            },
          },
          actionId,
        );
      else
        emit(
          {
            type: "PLAYER_GIVE_ITEM",
            payload: {
              itemId: item,
              actionId,
              npcId: helper,
              count: 1,
              instanceId: "market-paper-bag",
            },
          },
          actionId,
        );
    },
    quest(kind: "start" | "complete", questId: string) {
      if (experience !== "beijing") return;
      if (kind === "start")
        emit({ type: "QUEST_STARTED", payload: { questId } });
      else
        emit(
          { type: "QUEST_COMPLETED", payload: { questId } },
          "quest-complete:" + questId,
        );
    },
    answer(grade: Evidence, exerciseId: string, skillId: string) {
      if (grade === "unverified") return;
      if (
        emit({
          type:
            grade === "correct"
              ? "PLAYER_CORRECT_ANSWER"
              : "PLAYER_WRONG_ANSWER",
          payload: { exerciseId, skillId, assisted: false },
        })
      ) {
        if (grade === "correct") correct++;
        else wrong++;
      }
    },
    reviews(count: number) {
      if (closed || !Number.isSafeInteger(count) || count < 0 || count === due)
        return;
      due = count;
      if (count) emit({ type: "LEARNING_REVIEW_DUE", payload: { count } });
    },
    snapshot() {
      return {
        version: 1 as const,
        world: { id: world, previous, tick },
        player: { position: position ? { ...position } : undefined },
        learning: { due, correct, wrong },
        events: bus.snapshot(),
      };
    },
    dispose() {
      closed = true;
      world = undefined;
      previous = undefined;
      position = undefined;
      nearby = undefined;
      due = 0;
      correct = 0;
      wrong = 0;
      bus.dispose();
    },
  };
}

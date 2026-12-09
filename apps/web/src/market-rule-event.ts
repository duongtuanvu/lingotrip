import droppedSlip from "../../../content/events/beijing/market-dropped-slip.json" with { type: "json" };
import tasting from "../../../content/events/beijing/market-tasting.json" with { type: "json" };
import mixedLabels from "../../../content/events/beijing/market-mixed-labels.json" with { type: "json" };
import { marketParcelQuestion } from "../../../packages/language/market-parcel-label.ts";
import {
  compileWorldEvent,
  restoreWorldEvent,
  worldEventRun,
  type EventDefinition,
} from "../../../packages/core/world-events.ts";
import type { RuntimeEntities } from "../../../packages/core/runtime-entities.ts";
import type { Entity } from "../../../packages/core/world.ts";

const resources = {
  assets: new Set(["tasting-card", "paper-bag"]),
  items: new Set(["delivery-slip-receipt"]),
  exercises: new Set([marketParcelQuestion.id]),
};
type Save = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Content = typeof tasting | typeof mixedLabels | typeof droppedSlip;
type Grant = (item: string, count: number, effectId: string) => boolean;
type Run = ReturnType<typeof worldEventRun>;

function program(
  content: Content,
  plan: Readonly<EventDefinition>,
  registry: RuntimeEntities,
  storage: Save | undefined,
  session: string,
  instance: string,
  key: string,
  grant?: Grant,
) {
  let run: Run | undefined;
  let tick = 0;
  let durable = Boolean(storage);
  let completedHandoff = false;

  function apply(
    action: NonNullable<ReturnType<Run["view"]>["effect"]>["action"],
    effectId: string,
  ) {
    switch (action.kind) {
      case "spawn": {
        const row = plan.actors.find((item) => item.id === action.actor);
        return (
          !!row &&
          (Boolean(registry.get(row.id)) ||
            registry.spawn({
              ...row,
              label: content.note.label,
              visible: true,
              interactive: true,
              solid: false,
            }))
        );
      }
      case "despawn":
        registry.despawn(action.actor);
        return true;
      case "move":
        return registry.move(action.actor, action.at);
      case "grant-item":
        return grant?.(action.item, action.count, effectId) === true;
      case "cleanup":
        action.actorIds.forEach((actor) => registry.despawn(actor));
        return true;
      default:
        return false;
    }
  }

  if (storage) {
    try {
      const raw = storage.getItem(key);
      if (raw !== null) {
        const restored = restoreWorldEvent(plan, session, JSON.parse(raw));
        if (!restored) throw new Error("Invalid market event save");
        const snapshot = restored.snapshot();
        const replay = worldEventRun(plan, snapshot.instance, session);
        for (const entry of snapshot.journal) {
          const effect =
            entry.kind === "receipt" ? replay.view().effect : undefined;
          if (
            !replay.accept(entry) ||
            (effect && !apply(effect.action, effect.id))
          )
            throw new Error("Cannot restore market event actors");
          if ("context" in entry) tick = Math.max(tick, entry.context.tick);
        }
        run = replay;
      }
    } catch {
      plan.actors.forEach((actor) => registry.despawn(actor.id));
      durable = false;
    }
  }

  const ctx = () => ({ world: "market", tick: ++tick, busy: false, flags: [] });
  const save = () => {
    if (!durable || !run) return;
    try {
      storage?.setItem(key, JSON.stringify(run.snapshot()));
    } catch {
      durable = false;
    }
  };
  function drive() {
    if (!run) return false;
    let changed = false;
    for (let i = 0; i < 20; i++) {
      const { status, effect } = run.view();
      if (effect) {
        if (!apply(effect.action, effect.id)) {
          if (!run.accept({ kind: "cancel" })) break;
          continue;
        }
        changed = true;
        if (!run.accept({ kind: "receipt", id: effect.id })) break;
      } else if (status === "completed" || status === "cancelled") {
        if (!run.accept({ kind: "cleanup" })) break;
      } else if (status === "running" || status === "scheduled") {
        if (!run.accept({ kind: "advance", context: ctx() })) break;
      } else break;
    }
    save();
    return changed;
  }

  if (run) drive();

  return {
    trigger: content.trigger,
    active: () =>
      !!run && ["scheduled", "running", "waiting"].includes(run.view().status),
    start() {
      if (run) return false;
      run = worldEventRun(plan, instance, session);
      if (
        !run.accept({ kind: "validate" }) ||
        !run.accept({ kind: "schedule", context: ctx() })
      )
        return false;
      return drive();
    },
    interact(entityId: string) {
      if (
        (entityId !== content.note.id &&
          (!("handoff" in content) || entityId !== content.handoff)) ||
        !run?.accept({
          kind: "signal",
          signal: "interaction",
          ref: entityId,
          context: ctx(),
        })
      )
        return false;
      const changed = drive();
      if (
        "handoff" in content &&
        entityId === content.handoff &&
        run.view().status === "cleanup" &&
        run.view().cursor === "done"
      )
        completedHandoff = true;
      return changed;
    },
    takeHandoff(entityId: string) {
      if (
        !("handoff" in content) ||
        entityId !== content.handoff ||
        !completedHandoff
      )
        return;
      completedHandoff = false;
      return "Bạn đã bàn giao phiếu và nhận một biên nhận trong túi đồ.";
    },
    read(entity: Entity): Entity | undefined {
      return entity.id === content.note.id && registry.get(entity.id)
        ? {
            ...entity,
            message:
              content.id === mixedLabels.id && run?.view().cursor === "collect"
                ? marketParcelQuestion.done
                : content.note.message,
          }
        : undefined;
    },
    question(entityId: string) {
      return content.id === mixedLabels.id &&
        entityId === content.note.id &&
        registry.get(entityId) &&
        run?.view().status === "waiting" &&
        run.view().cursor === "label"
        ? marketParcelQuestion
        : undefined;
    },
    solve(ref: string) {
      if (
        !run?.accept({
          kind: "signal",
          signal: "correct-answer",
          ref,
          context: ctx(),
        })
      )
        return false;
      drive();
      return run.view().cursor === "collect";
    },
    leave() {
      if (!run?.accept({ kind: "cancel" })) return;
      drive();
      run = undefined;
      if (durable) {
        try {
          storage?.removeItem(key);
        } catch {
          durable = false;
        }
      }
    },
  };
}

/** Event starts are serialized so optional events do not stack in the market. */
export function createMarketRuleEvent(
  registry: RuntimeEntities,
  storage?: Save,
  grant?: Grant,
) {
  const programs = [
    {
      content: droppedSlip,
      session: "beijing-market-slip-v1",
      instance: "slip-once",
      key: "lingotrip:rpg:market-dropped-slip:beijing:v1",
    },
    {
      content: tasting,
      session: "beijing-market-tasting-v1",
      instance: "tasting-once",
      key: "lingotrip:rpg:market-tasting:beijing:v1",
    },
    {
      content: mixedLabels,
      session: "beijing-market-labels-v1",
      instance: "labels-once",
      key: "lingotrip:rpg:market-mixed-labels:beijing:v1",
    },
  ].flatMap(({ content, session, instance, key }) => {
    const plan = compileWorldEvent(content, resources);
    return plan
      ? [
          program(
            content,
            plan,
            registry,
            storage,
            session,
            instance,
            key,
            grant,
          ),
        ]
      : [];
  });

  return {
    interaction(entityId: string, busy: boolean) {
      if (busy) return false;
      if (programs.some((event) => event.active()))
        return programs.some((event) => event.interact(entityId));
      return (
        programs.find((event) => event.trigger === entityId)?.start() ?? false
      );
    },
    read(entity: Entity) {
      return programs.map((event) => event.read(entity)).find(Boolean);
    },
    takeHandoff(entityId: string) {
      return programs.map((event) => event.takeHandoff(entityId)).find(Boolean);
    },
    question(entityId: string) {
      return programs.map((event) => event.question(entityId)).find(Boolean);
    },
    answer(entityId: string, optionId: string) {
      const event = programs.find((candidate) => candidate.question(entityId));
      if (
        !event ||
        !marketParcelQuestion.options.some(({ id }) => id === optionId)
      )
        return;
      if (optionId !== marketParcelQuestion.correct)
        return { correct: false, feedback: marketParcelQuestion.wrongFeedback };
      if (event.solve(marketParcelQuestion.id))
        return {
          correct: true,
          feedback: marketParcelQuestion.correctFeedback,
        };
    },
    leave() {
      programs.forEach((event) => event.leave());
    },
  };
}

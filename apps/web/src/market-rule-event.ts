import content from "../../../content/events/beijing/market-tasting.json" with { type: "json" };
import {
  compileWorldEvent,
  restoreWorldEvent,
  worldEventRun,
} from "../../../packages/core/world-events.ts";
import type { RuntimeEntities } from "../../../packages/core/runtime-entities.ts";
import type { Entity } from "../../../packages/core/world.ts";

const resources = {
  assets: new Set(["tasting-card"]),
  items: new Set<string>(),
  exercises: new Set<string>(),
};
const plan = compileWorldEvent(content, resources);
const session = "beijing-market-tasting-v1";
const instance = "tasting-once";
const key = "lingotrip:rpg:market-tasting:beijing:v1";
type Save = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Apply one authored program using the same registry as the existing market pilot. */
export function createMarketRuleEvent(
  registry: RuntimeEntities,
  storage?: Save,
) {
  let run: ReturnType<typeof worldEventRun> | undefined;
  let tick = 0;
  let durable = Boolean(storage);
  if (plan && storage) {
    try {
      const raw = storage.getItem(key);
      if (raw !== null) {
        run = restoreWorldEvent(plan, session, JSON.parse(raw));
        if (!run) durable = false;
        for (const entry of run?.snapshot().journal ?? [])
          if ("context" in entry) tick = Math.max(tick, entry.context.tick);
      }
    } catch {
      durable = false;
    }
  }
  const ctx = (busy: boolean) => ({
    world: "market",
    tick: ++tick,
    busy,
    flags: [],
  });
  function spawn(actor: string) {
    const row = plan?.actors.find((item) => item.id === actor);
    return (
      !!row &&
      (Boolean(registry.get(actor)) ||
        registry.spawn({
          ...row,
          label: content.note.label,
          visible: true,
          interactive: true,
          solid: false,
        }))
    );
  }
  const save = () => {
    if (!durable || !run) return;
    try {
      storage?.setItem(key, JSON.stringify(run.snapshot()));
    } catch {
      durable = false;
    }
  };

  // The only persisted in-flight state exposed by this adapter is waiting on the card.
  if (
    run?.view().status === "waiting" &&
    run.view().cursor === "read" &&
    !spawn(content.note.id)
  ) {
    run = undefined;
    durable = false;
  }

  function drive(busy: boolean) {
    if (!run) return false;
    let changed = false;
    for (let i = 0; i < 12; i++) {
      const step = run.view();
      const effect = step.effect;
      if (effect?.action.kind === "spawn") {
        if (!spawn(effect.action.actor)) {
          run.accept({ kind: "cancel" });
          continue;
        }
        changed = true;
        if (!run.accept({ kind: "receipt", id: effect.id })) break;
      } else if (effect?.action.kind === "cleanup") {
        for (const actor of effect.action.actorIds)
          changed = registry.despawn(actor) || changed;
        run.accept({ kind: "receipt", id: effect.id });
      } else if (step.status === "completed" || step.status === "cancelled") {
        if (!run.accept({ kind: "cleanup" })) break;
      } else if (step.status === "running" || step.status === "scheduled") {
        if (!run.accept({ kind: "advance", context: ctx(busy) })) break;
      } else break;
    }
    return changed;
  }
  return {
    interaction(entityId: string, busy: boolean) {
      if (!plan || busy) return false;
      if (entityId === content.trigger && !run) {
        run = worldEventRun(plan, instance, session);
        run.accept({ kind: "validate" });
        run.accept({ kind: "schedule", context: ctx(busy) });
      } else if (entityId === content.note.id && run) {
        if (
          !run.accept({
            kind: "signal",
            signal: "interaction",
            ref: entityId,
            context: ctx(busy),
          })
        )
          return false;
      } else return false;
      const changed = drive(busy);
      save();
      return changed;
    },
    read(entity: Entity): Entity | undefined {
      return entity.id === content.note.id && registry.get(entity.id)
        ? { ...entity, message: content.note.message }
        : undefined;
    },
    leave() {
      if (!run?.accept({ kind: "cancel" })) return;
      drive(false);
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

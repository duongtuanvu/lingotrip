import {
  RuntimeEntities,
  type RuntimeEntity,
} from "../../../packages/core/runtime-entities.ts";
import {
  distance,
  type Point,
  type Entity,
  type World,
} from "../../../packages/core/world.ts";

export type MarketStep = "idle" | "search" | "return" | "done";
export const marketBagActors = {
  helper: {
    id: "dyn:market-helper",
    kind: "npc",
    x: 8.65,
    y: 8.8,
    label: "Tiểu Hà",
  },
  bag: {
    id: "dyn:market-paper-bag",
    kind: "object",
    x: 6.7,
    y: 9.9,
    label: "Túi giấy của quầy",
  },
} as const satisfies Record<string, Entity>;
const helper = marketBagActors.helper.id;
const bag = marketBagActors.bag.id;
const key = "lingotrip:rpg:market:beijing:v1";

export function readMarketStep(value: unknown): MarketStep {
  if (typeof value !== "object" || value === null) return "idle";
  const data = value as Record<string, unknown>;
  return data.version === 1 &&
    data.experience === "beijing" &&
    data.world === "market" &&
    (data.step === "search" || data.step === "return" || data.step === "done")
    ? data.step
    : "idle";
}

export function createMarketPilot(
  world: World,
  initial: unknown,
  save: (step: MarketStep) => boolean | void,
  actor: Point = world.spawn,
  layout?: { helper: Point; helperReturn: Point; bag: Point },
) {
  const registry = new RuntimeEntities("beijing", world, [
    "npc",
    "paper-bag",
    "tasting-card",
  ]);
  let step = readMarketStep(initial);
  const base = { visible: true, solid: false, interactive: true };
  function npc(stage: MarketStep): RuntimeEntity {
    return {
      ...base,
      ...marketBagActors.helper,
      asset: "npc",
      ...(stage === "return"
        ? (layout?.helperReturn ?? { x: 8.6, y: 11.3 })
        : layout?.helper),
      emotion: stage === "return" ? "happy" : "concerned",
      speech:
        stage === "return"
          ? "Bạn đã tìm thấy túi giấy của quầy rồi!"
          : "Bạn có thấy một chiếc túi giấy gần lối đi không?",
    };
  }
  if (step !== "done") registry.spawn(npc(step));
  function revealBag(player: Point) {
    return registry.spawn({
      ...base,
      ...marketBagActors.bag,
      ...layout?.bag,
      asset: "paper-bag",
      // Don't put a new collider under a player restored from an older save.
      solid: distance(player, layout?.bag ?? marketBagActors.bag) >= 0.6,
    });
  }
  if (step === "search") revealBag(actor);

  function interact(entity: Entity, player = actor) {
    const row = registry.get(entity.id);
    if (!row) return;
    let message = row.speech;
    if (entity.id === helper && step === "idle" && revealBag(player)) {
      if (save("search") === false) {
        registry.despawn(bag);
        return {
          ...entity,
          message: "Bạn chưa thể nhận lời nhờ này. Hãy thử lại sau.",
        };
      }
      step = "search";
      message =
        "Bạn hãy tìm chiếc túi giấy gần lối đi và mang nó về quầy giúp tôi nhé.";
    } else if (entity.id === bag && step === "search") {
      if (save("return") === false)
        return {
          ...entity,
          message:
            "Bạn chưa thể cất chiếc túi giấy vào hành lý. Hãy thử lại sau.",
        };
      step = "return";
      registry.despawn(bag);
      registry.update(helper, npc(step));
      message =
        "Bạn đã nhặt được một chiếc túi giấy. Bạn hãy mang chiếc túi này đến cho Tiểu Hà.";
    } else if (entity.id === helper && step === "return") {
      if (save("done") === false)
        return {
          ...entity,
          message: "Tiểu Hà chưa nhận được chiếc túi giấy. Bạn hãy thử lại.",
        };
      message =
        "Cảm ơn bạn đã mang chiếc túi giấy về quầy. Tôi có thể đóng gói trái cây cho khách rồi!";
      step = "done";
      registry.despawn(helper);
    }
    return { ...entity, message };
  }
  return { registry, interact };
}

export function marketPilotStorage(
  storage: Pick<Storage, "getItem" | "setItem"> | undefined,
) {
  let state: unknown;
  try {
    state = JSON.parse(storage?.getItem(key) ?? "null");
  } catch {
    /* use initial state */
  }
  return {
    load: () => state,
    save: (step: MarketStep) => {
      state = { version: 1, experience: "beijing", world: "market", step };
      try {
        storage?.setItem(key, JSON.stringify(state));
      } catch {
        /* the active session still works */
      }
    },
  };
}

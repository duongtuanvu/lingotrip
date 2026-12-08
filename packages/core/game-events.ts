import { experienceOwnsWorld, type ExperienceId } from "./experiences.ts";

export type GameEventPayloads = {
  PLAYER_ENTER_ZONE: { previousWorld?: string };
  PLAYER_EXIT_ZONE: { nextWorld: string };
  PLAYER_NEAR_NPC: { npcId: string };
  PLAYER_INTERACT: { entityId: string };
  NPC_CONVERSATION_COMPLETED: { npcId: string; scenarioId: string };
  PLAYER_IDLE: { durationTicks: number };
  PLAYER_COLLECT_ITEM: {
    itemId: string;
    actionId: string;
    count: number;
    instanceId?: string;
  };
  PLAYER_BUY_ITEM: {
    itemId: string;
    actionId: string;
    vendorId: string;
    count: number;
  };
  PLAYER_GIVE_ITEM: {
    itemId: string;
    actionId: string;
    npcId: string;
    count: number;
    instanceId?: string;
  };
  PLAYER_WRONG_ANSWER: {
    exerciseId: string;
    skillId: string;
    assisted: boolean;
  };
  PLAYER_CORRECT_ANSWER: {
    exerciseId: string;
    skillId: string;
    assisted: boolean;
  };
  PLAYER_REPEAT_MISTAKE: { skillId: string; count: number };
  QUEST_STARTED: { questId: string };
  QUEST_COMPLETED: { questId: string };
  ITEM_DISCOVERED: { itemId: string };
  NPC_RELATIONSHIP_CHANGED: { npcId: string; from: string; to: string };
  WORLD_TIME_CHANGED: { minute: number };
  WEATHER_CHANGED: { previous: string; current: string };
  LEARNING_REVIEW_DUE: { count: number };
  ASSESSMENT_COMPLETED: {
    assessmentId: string;
    attemptId: string;
    passed: boolean;
  };
  STORY_FLAG_CHANGED: { flag: string; active: boolean };
};

export type GameEventType = keyof GameEventPayloads;
export type EventSession = Readonly<{
  experience: ExperienceId;
  session: string;
}>;
type EventFields = {
  /** Stable event identity within an active session. */
  id: string;
  world: string;
  /** Caller-provided in-game clock; publishing never reads wall clock. */
  tick: number;
};
export type GameEventInput = {
  [K in GameEventType]: EventFields & {
    type: K;
    payload: Readonly<GameEventPayloads[K]>;
  };
}[GameEventType];
export type GameEvent = Readonly<
  GameEventInput & EventSession & { sequence: number }
>;
type Callback = (event: GameEvent) => void;
type Observer = {
  type: GameEventType | "*";
  world?: string;
  callback: Callback;
};
type Options = {
  capacity?: number;
  maxBurst?: number;
  onListenerError?: (error: unknown) => void;
};
const validId = /^[a-zA-Z0-9][a-zA-Z0-9:._-]{0,95}$/;
type Field =
  | "id"
  | "optional-id"
  | "count"
  | "boolean"
  | "minute"
  | "world"
  | "optional-world";
const answers = {
  exerciseId: "id",
  skillId: "id",
  assisted: "boolean",
} as const;
const shapes: {
  [K in GameEventType]: Record<keyof GameEventPayloads[K], Field>;
} = {
  PLAYER_ENTER_ZONE: { previousWorld: "optional-world" },
  PLAYER_EXIT_ZONE: { nextWorld: "world" },
  PLAYER_NEAR_NPC: { npcId: "id" },
  PLAYER_INTERACT: { entityId: "id" },
  NPC_CONVERSATION_COMPLETED: { npcId: "id", scenarioId: "id" },
  PLAYER_IDLE: { durationTicks: "count" },
  PLAYER_COLLECT_ITEM: {
    itemId: "id",
    actionId: "id",
    count: "count",
    instanceId: "optional-id",
  },
  PLAYER_BUY_ITEM: {
    itemId: "id",
    actionId: "id",
    vendorId: "id",
    count: "count",
  },
  PLAYER_GIVE_ITEM: {
    itemId: "id",
    actionId: "id",
    npcId: "id",
    count: "count",
    instanceId: "optional-id",
  },
  PLAYER_WRONG_ANSWER: answers,
  PLAYER_CORRECT_ANSWER: answers,
  PLAYER_REPEAT_MISTAKE: { skillId: "id", count: "count" },
  QUEST_STARTED: { questId: "id" },
  QUEST_COMPLETED: { questId: "id" },
  ITEM_DISCOVERED: { itemId: "id" },
  NPC_RELATIONSHIP_CHANGED: { npcId: "id", from: "id", to: "id" },
  WORLD_TIME_CHANGED: { minute: "minute" },
  WEATHER_CHANGED: { previous: "id", current: "id" },
  LEARNING_REVIEW_DUE: { count: "count" },
  ASSESSMENT_COMPLETED: {
    assessmentId: "id",
    attemptId: "id",
    passed: "boolean",
  },
  STORY_FLAG_CHANGED: { flag: "id", active: "boolean" },
};

function validPayload(
  experience: ExperienceId,
  type: GameEventType,
  input: unknown,
) {
  if (
    !Object.hasOwn(shapes, type) ||
    !input ||
    typeof input !== "object" ||
    Array.isArray(input)
  )
    return false;
  const shape = shapes[type] as Record<string, Field>;
  const data = input as Record<string, unknown>;
  if (Object.keys(data).some((key) => !Object.hasOwn(shape, key))) return false;
  return Object.entries(shape).every(([key, rule]) => {
    const value = data[key];
    if (rule === "id" || rule === "optional-id")
      return (
        (rule === "optional-id" && value === undefined) ||
        (typeof value === "string" && validId.test(value))
      );
    if (rule === "boolean") return typeof value === "boolean";
    if (rule === "world" || rule === "optional-world")
      return (
        (rule === "optional-world" && value === undefined) ||
        (typeof value === "string" && experienceOwnsWorld(experience, value))
      );
    return (
      typeof value === "number" &&
      Number.isSafeInteger(value) &&
      (rule === "minute" ? value >= 0 && value <= 1439 : value > 0)
    );
  });
}
const bounded = (value: number | undefined, fallback: number, max: number) =>
  Number.isSafeInteger(value) && value! >= 1 && value! <= max
    ? value!
    : fallback;
type PublishResult =
  | "accepted"
  | "duplicate"
  | "invalid"
  | "burst-limit"
  | "disposed";

export function gameEventBus(session: EventSession, options: Options = {}) {
  if (
    (session.experience !== "beijing" && session.experience !== "london") ||
    !validId.test(session.session)
  )
    throw new TypeError("Invalid game event session");
  const scope = Object.freeze({
    experience: session.experience,
    session: session.session,
  });
  const capacity = bounded(options.capacity, 96, 512);
  const maxBurst = bounded(options.maxBurst, 48, 256);
  const observers = new Set<Observer>();
  const history: GameEvent[] = [];
  const pending: GameEvent[] = [];
  const seen = new Set<string>();
  let disposed = false,
    draining = false,
    delivered = 0,
    sequence = 0;
  let lastTick = 0;

  function publish(input: GameEventInput): PublishResult {
    if (disposed) return "disposed";
    if (
      !input ||
      typeof input.id !== "string" ||
      !validId.test(input.id) ||
      !experienceOwnsWorld(scope.experience, input.world) ||
      !Number.isSafeInteger(input.tick) ||
      input.tick < 0 ||
      !validPayload(scope.experience, input.type, input.payload)
    )
      return "invalid";
    if (seen.has(input.id)) return "duplicate";
    if (input.tick < lastTick) return "invalid";
    if (
      !Number.isSafeInteger(sequence + 1) ||
      (draining && delivered + pending.length >= maxBurst)
    )
      return "burst-limit";

    const event: GameEvent = Object.freeze({
      ...scope,
      id: input.id,
      world: input.world,
      tick: input.tick,
      type: input.type,
      sequence: ++sequence,
      payload: Object.freeze({ ...input.payload }),
    }) as GameEvent;
    pending.push(event);
    seen.add(event.id);
    lastTick = event.tick;
    if (draining) return "accepted";
    draining = true;
    delivered = 0;
    try {
      while (!disposed && pending.length) {
        const next = pending.shift()!;
        delivered++;
        history.push(next);
        if (history.length > capacity) seen.delete(history.shift()!.id);
        for (const observer of [...observers]) {
          if (disposed || !observers.has(observer)) continue;
          if (observer.type !== "*" && observer.type !== next.type) continue;
          if (observer.world !== undefined && observer.world !== next.world)
            continue;
          try {
            observer.callback(next);
          } catch (error) {
            try {
              options.onListenerError?.(error);
            } catch {
              /* one observer cannot block the bus */
            }
          }
        }
      }
    } finally {
      draining = false;
    }
    return "accepted";
  }

  function subscribe<K extends GameEventType>(
    type: K,
    callback: (event: Extract<GameEvent, { type: K }>) => void,
    world?: string,
  ): () => void {
    return observe(type, callback as Callback, world);
  }

  function observe(
    type: GameEventType | "*",
    callback: Callback,
    world?: string,
  ) {
    if (disposed) return () => {};
    if (world && !experienceOwnsWorld(scope.experience, world))
      throw new TypeError("Invalid observer world");
    const observer = { type, callback, world };
    observers.add(observer);
    return () => {
      observers.delete(observer);
    };
  }

  return {
    publish,
    subscribe,
    subscribeAll: (callback: Callback, world?: string) =>
      observe("*", callback, world),
    snapshot: () => ({
      version: 1 as const,
      scope: { ...scope },
      sequence,
      events: [...history],
    }),
    dispose: () => {
      disposed = true;
      observers.clear();
      pending.length = 0;
      history.length = 0;
      seen.clear();
    },
  };
}

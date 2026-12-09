import { experienceOwnsWorld, type ExperienceId } from "./experiences.ts";
import { worldById } from "./content.ts";
import { canStand, distance, route, type Point } from "./world.ts";

type Actor = Point & { id: string; asset: string; kind: "npc" | "object" };
type Action =
  | { kind: "spawn" | "despawn"; actor: string }
  | { kind: "move"; actor: string; at: Point }
  | { kind: "speak"; actor: string; text: string }
  | { kind: "set-flag"; flag: string; value: boolean }
  | { kind: "grant-item"; item: string; count: number };
type Step =
  | { kind: "action"; action: Action; next: string }
  | {
      kind: "wait";
      signal: "interaction" | "correct-answer";
      ref: string;
      next: string;
    }
  | { kind: "branch"; flag: string; yes: string; no: string }
  | { kind: "finish"; outcome: "completed" | "cancelled" };
export type EventDefinition = {
  id: string;
  version: number;
  experience: ExperienceId;
  world: string;
  entry: string;
  requiredFlag?: string;
  cooldownTicks: number;
  actors: Actor[];
  steps: Record<string, Step>;
};
type Resources = {
  assets: ReadonlySet<string>;
  items: ReadonlySet<string>;
  exercises: ReadonlySet<string>;
};
const id = /^[a-z][a-z0-9-]{0,47}$/;
const runtimeId = /^dyn:[a-z][a-z0-9-]{0,43}$/;
const isId = (value: unknown): value is string =>
  typeof value === "string" && id.test(value);
const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const whole = (
  value: unknown,
  min: number,
  max = Number.MAX_SAFE_INTEGER,
): value is number =>
  typeof value === "number" &&
  Number.isSafeInteger(value) &&
  value >= min &&
  value <= max;

function freezeData<T>(input: T): Readonly<T> {
  if (typeof input === "object" && input !== null) {
    for (const value of Object.values(input)) freezeData(value);
    Object.freeze(input);
  }
  return input;
}
const compiled = new WeakSet<object>();

/** Parse and verify a small acyclic declarative program. No arbitrary executable fields. */
export function compileWorldEvent(
  raw: unknown,
  resources: Resources,
): Readonly<EventDefinition> | undefined {
  if (
    !record(raw) ||
    !isId(raw.id) ||
    !whole(raw.version, 1, 65535) ||
    (raw.experience !== "beijing" && raw.experience !== "london") ||
    typeof raw.world !== "string" ||
    !experienceOwnsWorld(raw.experience, raw.world) ||
    !isId(raw.entry) ||
    !whole(raw.cooldownTicks, 0, 1_000_000) ||
    (raw.requiredFlag !== undefined && !isId(raw.requiredFlag)) ||
    !Array.isArray(raw.actors) ||
    raw.actors.length > 12 ||
    !record(raw.steps) ||
    Object.keys(raw.steps).length < 1 ||
    Object.keys(raw.steps).length > 32
  )
    return;
  const world = worldById.get(raw.world)!;
  const actors = new Map<string, Actor>();
  function point(value: unknown): Point | undefined {
    if (
      !record(value) ||
      typeof value.x !== "number" ||
      typeof value.y !== "number" ||
      !canStand(world, { x: value.x, y: value.y })
    )
      return;
    const at = { x: value.x, y: value.y };
    if (
      [world.spawn, ...world.entities.filter((e) => e.kind === "portal")].some(
        (p) => distance(p, at) < 0.6,
      )
    )
      return;
    const last = route(world, world.spawn, at, 0.85).at(-1) ?? world.spawn;
    if (distance(last, at) > 0.95) return;
    return at;
  }
  for (const value of raw.actors) {
    if (
      !record(value) ||
      typeof value.id !== "string" ||
      !runtimeId.test(value.id) ||
      actors.has(value.id) ||
      typeof value.asset !== "string" ||
      !resources.assets.has(value.asset) ||
      (value.kind !== "npc" && value.kind !== "object")
    )
      return;
    const at = point(value);
    if (!at) return;
    actors.set(value.id, {
      ...at,
      id: value.id,
      asset: value.asset,
      kind: value.kind,
    });
  }
  const staticTalk = new Set(
    world.entities.filter((e) => e.kind === "npc").map((e) => e.id),
  );
  const targets = new Set(
    world.entities
      .filter((e) => e.kind !== "portal" && e.label)
      .map((e) => e.id),
  );
  function action(value: unknown): Action | undefined {
    if (!record(value)) return;
    const who = typeof value.actor === "string" ? value.actor : "";
    switch (value.kind) {
      case "spawn":
      case "despawn":
        if (actors.has(who)) return { kind: value.kind, actor: who };
        break;
      case "move": {
        const at = point(value.at);
        if (at && actors.has(who)) return { kind: "move", actor: who, at };
        break;
      }
      case "speak":
        if (
          (staticTalk.has(who) || actors.get(who)?.kind === "npc") &&
          typeof value.text === "string" &&
          value.text.trim().length > 0 &&
          value.text.length <= 220
        )
          return { kind: "speak", actor: who, text: value.text };
        break;
      case "set-flag":
        if (isId(value.flag) && typeof value.value === "boolean")
          return { kind: "set-flag", flag: value.flag, value: value.value };
        break;
      case "grant-item":
        if (
          typeof value.item === "string" &&
          /^[a-zA-Z][a-zA-Z0-9-]{0,47}$/.test(value.item) &&
          resources.items.has(value.item) &&
          whole(value.count, 1, 20)
        )
          return { kind: "grant-item", item: value.item, count: value.count };
    }
  }
  const steps: Record<string, Step> = Object.create(null) as Record<
    string,
    Step
  >;
  for (const [key, value] of Object.entries(raw.steps)) {
    if (!isId(key) || !record(value)) return;
    if (value.kind === "action" && isId(value.next)) {
      const parsed = action(value.action);
      if (!parsed) return;
      steps[key] = { kind: "action", action: parsed, next: value.next };
    } else if (
      value.kind === "wait" &&
      isId(value.next) &&
      typeof value.ref === "string" &&
      ((value.signal === "interaction" &&
        (actors.has(value.ref) || targets.has(value.ref))) ||
        (value.signal === "correct-answer" &&
          resources.exercises.has(value.ref)))
    ) {
      steps[key] = {
        kind: "wait",
        signal: value.signal,
        ref: value.ref,
        next: value.next,
      };
    } else if (
      value.kind === "branch" &&
      isId(value.flag) &&
      isId(value.yes) &&
      isId(value.no)
    ) {
      steps[key] = {
        kind: "branch",
        flag: value.flag,
        yes: value.yes,
        no: value.no,
      };
    } else if (
      value.kind === "finish" &&
      (value.outcome === "completed" || value.outcome === "cancelled")
    ) {
      steps[key] = { kind: "finish", outcome: value.outcome };
    } else return;
  }
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const order: string[] = [];
  function visit(key: string): boolean {
    if (visited.has(key)) return true;
    if (visiting.has(key) || !Object.hasOwn(steps, key)) return false;
    visiting.add(key);
    const step = steps[key];
    const edges =
      step.kind === "finish"
        ? []
        : step.kind === "branch"
          ? [step.yes, step.no]
          : [step.next];
    if (!edges.every(visit)) return false;
    visiting.delete(key);
    visited.add(key);
    order.push(key);
    return true;
  }
  if (!visit(raw.entry) || visited.size !== Object.keys(steps).length) return;
  // Compile both the definite and possible actor sets across joins.
  type Flow = { must: Set<string>; may: Set<string> };
  const flow = new Map<string, Flow>();
  function reach(key: string, from: Flow) {
    const known = flow.get(key);
    flow.set(
      key,
      known
        ? {
            must: new Set(
              [...known.must].filter((actor) => from.must.has(actor)),
            ),
            may: new Set([...known.may, ...from.may]),
          }
        : { must: new Set(from.must), may: new Set(from.may) },
    );
  }
  reach(raw.entry, { must: new Set(), may: new Set() });
  for (const key of order.reverse()) {
    const step = steps[key];
    const here = flow.get(key)!;
    if (step.kind === "action") {
      const a = step.action;
      if (a.kind === "spawn") {
        if (here.may.has(a.actor)) return;
        here.must.add(a.actor);
        here.may.add(a.actor);
      } else if (
        a.kind === "despawn" ||
        a.kind === "move" ||
        (a.kind === "speak" && actors.has(a.actor))
      ) {
        if (!here.must.has(a.actor)) return;
        if (a.kind === "despawn") {
          here.must.delete(a.actor);
          here.may.delete(a.actor);
        }
      }
      reach(step.next, here);
    } else if (step.kind === "wait") {
      if (
        step.signal === "interaction" &&
        actors.has(step.ref) &&
        !here.must.has(step.ref)
      )
        return;
      reach(step.next, here);
    } else if (step.kind === "branch") {
      reach(step.yes, here);
      reach(step.no, here);
    }
  }
  const definition = freezeData<EventDefinition>({
    id: raw.id,
    version: raw.version,
    experience: raw.experience,
    world: raw.world,
    entry: raw.entry,
    ...(raw.requiredFlag ? { requiredFlag: raw.requiredFlag } : {}),
    cooldownTicks: raw.cooldownTicks,
    actors: [...actors.values()],
    steps,
  });
  compiled.add(definition);
  return definition;
}

type Status =
  | "proposed"
  | "validated"
  | "scheduled"
  | "running"
  | "waiting"
  | "completed"
  | "cancelled"
  | "cleanup";
type Context = {
  world: string;
  tick: number;
  busy: boolean;
  flags: readonly string[];
  previousFinish?: number;
};
type Input =
  | { kind: "validate" }
  | { kind: "schedule" | "advance"; context: Context }
  | { kind: "receipt"; id: string }
  | {
      kind: "signal";
      signal: "interaction" | "correct-answer";
      ref: string;
      context: Context;
    }
  | { kind: "cancel" | "cleanup" };
type Effect =
  | { id: string; action: Action }
  | { id: string; action: { kind: "cleanup"; actorIds: string[] } };

export function worldEventRun(
  def: Readonly<EventDefinition>,
  instance: string,
  session: string,
) {
  if (!compiled.has(def) || !isId(instance) || !isId(session))
    throw new TypeError("Invalid event run");
  let status: Status = "proposed";
  let cursor = def.entry;
  let outcome: "completed" | "cancelled" | undefined;
  let lastTick = -1;
  let cleaned = false;
  let pending: Effect | undefined;
  const cleanupId = instance + ":cleanup";
  const definitionKey = JSON.stringify(def);
  const journal: Input[] = [];
  const logLimit = 2 * Object.keys(def.steps).length + 8;
  // Disallow skipping use of context or overlong history on restore. Applied
  // effects have stable IDs; hosts must persist their receipts idempotently.
  function allowed(context: Context, checkFlag = false) {
    return (
      context?.world === def.world &&
      context.busy === false &&
      whole(context.tick, Math.max(0, lastTick)) &&
      Array.isArray(context.flags) &&
      context.flags.length <= 64 &&
      context.flags.every(isId) &&
      (!checkFlag ||
        !def.requiredFlag ||
        context.flags.includes(def.requiredFlag))
    );
  }
  const copyContext = (c: Context): Context => ({
    world: c.world,
    tick: c.tick,
    busy: c.busy,
    flags: [...new Set(c.flags)].sort(),
    ...(whole(c.previousFinish, 0, c.tick)
      ? { previousFinish: c.previousFinish }
      : {}),
  });
  function accept(input: Input): boolean {
    if (!input || journal.length >= logLimit) return false;
    let safe: Input;
    if (input.kind === "validate" && status === "proposed") {
      status = "validated";
      safe = { kind: "validate" };
    } else if (
      input.kind === "schedule" &&
      status === "validated" &&
      allowed(input.context, true)
    ) {
      const { previousFinish, tick } = input.context;
      if (
        previousFinish !== undefined &&
        (!whole(previousFinish, 0, tick) ||
          tick - previousFinish < def.cooldownTicks)
      )
        return false;
      lastTick = tick;
      status = "scheduled";
      safe = {
        kind: input.kind,
        context: copyContext(input.context),
      };
    } else if (
      input.kind === "advance" &&
      (status === "scheduled" || status === "running") &&
      allowed(input.context)
    ) {
      const step = def.steps[cursor];
      if (step.kind === "action") {
        pending = { id: instance + ":effect:" + cursor, action: step.action };
        status = "waiting";
      } else if (step.kind === "wait") status = "waiting";
      else if (step.kind === "branch") {
        cursor = input.context.flags.includes(step.flag) ? step.yes : step.no;
        status = "running";
      } else status = outcome = step.outcome;
      safe = {
        kind: input.kind,
        context: copyContext(input.context),
      };
    } else if (
      input.kind === "receipt" &&
      status === "cleanup" &&
      !cleaned &&
      input.id === cleanupId
    ) {
      cleaned = true;
      safe = { kind: "receipt", id: input.id };
    } else if (
      input.kind === "receipt" &&
      status === "waiting" &&
      pending?.id === input.id
    ) {
      const step = def.steps[cursor];
      if (step.kind !== "action") return false;
      pending = undefined;
      cursor = step.next;
      status = "running";
      safe = { kind: "receipt", id: input.id };
    } else if (
      input.kind === "signal" &&
      status === "waiting" &&
      !pending &&
      allowed(input.context)
    ) {
      const step = def.steps[cursor];
      if (
        step.kind !== "wait" ||
        step.signal !== input.signal ||
        step.ref !== input.ref
      )
        return false;
      cursor = step.next;
      status = "running";
      safe = {
        kind: "signal",
        signal: input.signal,
        ref: input.ref,
        context: copyContext(input.context),
      };
    } else if (
      input.kind === "cancel" &&
      (status === "scheduled" || status === "waiting" || status === "running")
    ) {
      pending = undefined;
      status = outcome = "cancelled";
      safe = { kind: "cancel" };
    } else if (
      input.kind === "cleanup" &&
      (status === "cancelled" || status === "completed")
    ) {
      status = "cleanup";
      safe = { kind: "cleanup" };
    } else return false;
    if ("context" in safe) lastTick = safe.context.tick;
    journal.push(safe);
    return true;
  }
  return {
    accept,
    view: () => ({
      status,
      cursor,
      ...(outcome ? { outcome } : {}),
      effect: pending
        ? structuredClone(pending)
        : status === "cleanup" && !cleaned
          ? ({
              id: cleanupId,
              action: {
                kind: "cleanup" as const,
                actorIds: def.actors.map((actor) => actor.id),
              },
            } satisfies Effect)
          : undefined,
    }),
    snapshot: () => ({
      version: 1 as const,
      id: def.id,
      definitionVersion: def.version,
      definitionKey,
      world: def.world,
      experience: def.experience,
      instance,
      session,
      journal: structuredClone(journal),
    }),
  };
}

export function restoreWorldEvent(
  def: Readonly<EventDefinition>,
  session: string,
  raw: unknown,
) {
  if (
    !record(raw) ||
    raw.version !== 1 ||
    raw.id !== def.id ||
    raw.definitionVersion !== def.version ||
    raw.definitionKey !== JSON.stringify(def) ||
    raw.world !== def.world ||
    raw.experience !== def.experience ||
    raw.session !== session ||
    !isId(raw.instance) ||
    !Array.isArray(raw.journal) ||
    raw.journal.length > 2 * Object.keys(def.steps).length + 8
  )
    return;
  const run = worldEventRun(def, raw.instance, session);
  for (const entry of raw.journal) if (!run.accept(entry as Input)) return;
  return run;
}

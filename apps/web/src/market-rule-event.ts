import type { Point } from "../../../packages/core/world.ts";
import followups from "../../../content/events/beijing/market-followups.json" with { type: "json" };
import { marketEventQuestions } from "../../../packages/language/market-event-questions.ts";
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
  items: new Set(["delivery-slip-receipt", "market-thanks-postcard"]),
  exercises: new Set(marketEventQuestions.keys()),
};
type Save = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Note = { id: string; label: string; message: string };
type Content = {
  id: string;
  trigger: string;
  note: Note;
  extraNotes?: readonly Note[];
  title?: string;
  startMessage?: string;
  handoff?: string;
  handoffMessage?: string;
  question?: string;
  questionActor?: string;
  cursorMessages?: Record<string, string | undefined>;
  hints?: Record<string, string | undefined>;
};
type Grant = (item: string, count: number, effectId: string) => boolean;
type Place = (id: string, point: Point) => Point;
type Run = ReturnType<typeof worldEventRun>;

function program(
  content: Content,
  plan: Readonly<EventDefinition>,
  registry: RuntimeEntities,
  storage: Save | undefined,
  session: string,
  instance: string,
  key: string,
  grant: Grant | undefined,
  knownFlags: ReadonlySet<string>,
  place?: Place,
) {
  let run: Run | undefined;
  let tick = 0;
  let durable = Boolean(storage);
  let notice: { point: string; message: string } | undefined;
  const notes = new Map(
    [content.note, ...(content.extraNotes ?? [])].map((note) => [
      note.id,
      note,
    ]),
  );
  const questionSpec = content.question
    ? marketEventQuestions.get(content.question)
    : undefined;
  const title = content.title ?? content.note.label;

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
              ...(place?.(row.id, row) ?? {}),
              label: notes.get(row.id)?.label ?? content.note.label,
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
        return registry.move(
          action.actor,
          place?.(action.actor, action.at) ?? action.at,
        );
      case "grant-item":
        return grant?.(action.item, action.count, effectId) === true;
      case "cleanup":
        action.actorIds.forEach((actor) => registry.despawn(actor));
        return true;
      default:
        return false;
    }
  }

  if (storage && (!plan.requiredFlag || knownFlags.has(plan.requiredFlag))) {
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

  const ctx = (flags: readonly string[] = []) => ({
    world: "market",
    tick: ++tick,
    busy: false,
    flags,
  });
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
    id: plan.id,
    trigger: content.trigger,
    active: () =>
      !!run && ["scheduled", "running", "waiting"].includes(run.view().status),
    canStart(flags: readonly string[]) {
      return !run && (!plan.requiredFlag || flags.includes(plan.requiredFlag));
    },
    completed: () =>
      run?.view().status === "cleanup" && run.view().outcome === "completed",
    status() {
      const view = run?.view();
      if (!view || !["scheduled", "running", "waiting"].includes(view.status))
        return;
      const step = plan.steps[view.cursor];
      return {
        title,
        hint:
          content.hints?.[view.cursor] ??
          (step?.kind === "wait" && step.signal === "correct-answer"
            ? "Chọn câu trả lời tại sự kiện."
            : "Kiểm tra điểm tương tác tiếp theo trong chợ."),
      };
    },
    start(flags: readonly string[]) {
      if (run || (plan.requiredFlag && !flags.includes(plan.requiredFlag)))
        return false;
      const next = worldEventRun(plan, instance, session);
      if (
        !next.accept({ kind: "validate" }) ||
        !next.accept({ kind: "schedule", context: ctx(flags) })
      )
        return false;
      run = next;
      drive();
      if (content.startMessage && run.view().outcome !== "cancelled")
        notice = { point: content.trigger, message: content.startMessage };
      return run.view().outcome !== "cancelled";
    },
    interact(entityId: string) {
      if (
        !run?.accept({
          kind: "signal",
          signal: "interaction",
          ref: entityId,
          context: ctx(),
        })
      )
        return false;
      drive();
      if (
        entityId === content.handoff &&
        content.handoffMessage &&
        run.view().outcome === "completed"
      )
        notice = { point: entityId, message: content.handoffMessage };
      return true;
    },
    takeHandoff(entityId: string) {
      if (notice?.point !== entityId) return;
      const result = notice.message;
      notice = undefined;
      return result;
    },
    read(entity: Entity): Entity | undefined {
      const note = notes.get(entity.id);
      if (note && registry.get(entity.id))
        return {
          ...entity,
          message:
            content.cursorMessages?.[run?.view().cursor ?? ""] ?? note.message,
        };
    },
    question(entityId: string) {
      const view = run?.view();
      const step = view && plan.steps[view.cursor];
      return view?.status === "waiting" &&
        !view.effect &&
        step?.kind === "wait" &&
        step.signal === "correct-answer" &&
        questionSpec?.id === step.ref &&
        entityId === content.questionActor &&
        registry.get(entityId)
        ? questionSpec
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
      return run.view().outcome !== "cancelled";
    },
    leave() {
      if (!run?.accept({ kind: "cancel" })) return;
      drive();
      run = undefined;
      notice = undefined;
      if (durable) {
        try {
          storage?.removeItem(key);
        } catch {
          durable = false;
        }
      }
      return true;
    },
  };
}

/** Event starts are serialized so optional events do not stack in the market. */
export function createMarketRuleEvent(
  registry: RuntimeEntities,
  storage?: Save,
  grant?: Grant,
  place?: Place,
) {
  const restoredFlags = new Set<string>();
  const programs = [
    {
      content: {
        ...droppedSlip,
        handoffMessage:
          "Bạn đã bàn giao phiếu và nhận một biên nhận trong túi đồ.",
      },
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
      content: {
        ...mixedLabels,
        question: marketParcelQuestion.id,
        questionActor: mixedLabels.note.id,
        cursorMessages: { collect: marketParcelQuestion.done },
      },
      session: "beijing-market-labels-v1",
      instance: "labels-once",
      key: "lingotrip:rpg:market-mixed-labels:beijing:v1",
    },
    ...followups.map((content) => ({
      content,
      session: "beijing-" + content.id + "-v1",
      instance: content.id + "-once",
      key: "lingotrip:rpg:" + content.id + ":beijing:v1",
    })),
  ].flatMap(({ content, session, instance, key }) => {
    const plan = compileWorldEvent(content, resources);
    if (!plan) return [];
    const restored = program(
      content,
      plan,
      registry,
      storage,
      session,
      instance,
      key,
      grant,
      restoredFlags,
      place,
    );
    if (restored.completed()) restoredFlags.add(plan.id + "-done");
    return [restored];
  });

  const flags = () =>
    programs
      .filter((event) => event.completed())
      .map((event) => event.id + "-done");
  return {
    ids: programs.map((event) => event.id),
    status: () => programs.map((event) => event.status()).find(Boolean),
    completed: () =>
      programs.filter((event) => event.completed()).map((event) => event.id),
    interaction(entityId: string, busy: boolean) {
      if (busy) return false;
      if (programs.some((event) => event.active()))
        return programs.some((event) => event.interact(entityId));
      const currentFlags = flags();
      return (
        programs
          .find(
            (event) =>
              event.trigger === entityId && event.canStart(currentFlags),
          )
          ?.start(currentFlags) ?? false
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
      const question = event?.question(entityId);
      if (!question || !question.options.some(({ id }) => id === optionId))
        return;
      if (optionId !== question.correct)
        return { correct: false, feedback: question.wrongFeedback };
      if (event?.solve(question.id))
        return { correct: true, feedback: question.correctFeedback };
    },
    cancel() {
      return programs.some((event) => event.leave() === true);
    },
    leave() {
      programs.forEach((event) => event.leave());
    },
  };
}

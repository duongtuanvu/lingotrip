import assert from "node:assert/strict";
import test from "node:test";
import {
  compileWorldEvent,
  restoreWorldEvent,
  worldEventRun,
  type EventDefinition,
} from "../packages/core/world-events.ts";

const resources = {
  assets: new Set(["paper-bag"]),
  items: new Set(["paperBag"]),
  exercises: new Set(["shop-basics"]),
};
const id = "dyn:market-paper";
const context = (
  tick: number,
  options: {
    world?: string;
    busy?: boolean;
    flags?: string[];
    previousFinish?: number;
  } = {},
) => ({
  world: "market",
  tick,
  busy: false,
  flags: ["opened-market"],
  ...options,
});
const example = (): EventDefinition => ({
  id: "market-note",
  version: 1,
  experience: "beijing",
  world: "market",
  entry: "place",
  requiredFlag: "opened-market",
  cooldownTicks: 10,
  actors: [{ id, asset: "paper-bag", kind: "object", x: 6.7, y: 9.9 }],
  steps: {
    place: {
      kind: "action",
      action: { kind: "spawn", actor: id },
      next: "touch",
    },
    touch: { kind: "wait", signal: "interaction", ref: id, next: "check" },
    check: { kind: "branch", flag: "has-token", yes: "reward", no: "quiz" },
    quiz: {
      kind: "wait",
      signal: "correct-answer",
      ref: "shop-basics",
      next: "reward",
    },
    reward: {
      kind: "action",
      action: { kind: "grant-item", item: "paperBag", count: 1 },
      next: "resolve",
    },
    resolve: { kind: "finish", outcome: "completed" },
  },
});
const verified = () => {
  const definition = compileWorldEvent(example(), resources);
  assert.ok(definition);
  return definition;
};
function scheduled() {
  const definition = verified();
  const run = worldEventRun(definition, "visit-1", "test-session");
  assert.equal(run.view().status, "proposed");
  assert.ok(run.accept({ kind: "validate" }));
  assert.equal(run.view().status, "validated");
  assert.ok(
    run.accept({
      kind: "schedule",
      context: context(20, { previousFinish: 10 }),
    }),
  );
  assert.equal(run.view().status, "scheduled");
  return { definition, run };
}

test("versioned definition executes a deterministic wait, branch, one reward and cleanup with acknowledgements", () => {
  const { definition, run } = scheduled();
  assert.ok(run.accept({ kind: "advance", context: context(21) }));
  const spawn = run.view().effect!;
  assert.equal(spawn.action.kind, "spawn");
  assert.deepEqual(
    restoreWorldEvent(
      definition,
      "test-session",
      JSON.parse(JSON.stringify(run.snapshot())),
    )?.view(),
    run.view(),
  );
  assert.equal(run.accept({ kind: "advance", context: context(22) }), false);
  assert.ok(run.accept({ kind: "receipt", id: spawn.id }));
  assert.equal(run.accept({ kind: "receipt", id: spawn.id }), false);
  assert.ok(run.accept({ kind: "advance", context: context(23) }));
  assert.equal(
    run.accept({
      kind: "signal",
      signal: "interaction",
      ref: "wrong",
      context: context(24),
    }),
    false,
  );
  assert.ok(
    run.accept({
      kind: "signal",
      signal: "interaction",
      ref: id,
      context: context(25),
    }),
  );
  assert.ok(run.accept({ kind: "advance", context: context(26) }));
  assert.equal(run.view().cursor, "quiz");
  assert.ok(run.accept({ kind: "advance", context: context(27) }));
  assert.ok(
    run.accept({
      kind: "signal",
      signal: "correct-answer",
      ref: "shop-basics",
      context: context(28),
    }),
  );
  assert.ok(run.accept({ kind: "advance", context: context(29) }));
  const reward = run.view().effect!;
  assert.deepEqual(reward, {
    id: "visit-1:effect:reward",
    action: { kind: "grant-item", item: "paperBag", count: 1 },
  });
  assert.ok(run.accept({ kind: "receipt", id: reward.id }));
  assert.equal(run.accept({ kind: "receipt", id: reward.id }), false);
  assert.ok(run.accept({ kind: "advance", context: context(30) }));
  assert.equal(run.view().status, "completed");
  assert.ok(run.accept({ kind: "cleanup" }));
  assert.deepEqual(run.view().effect, {
    id: "visit-1:cleanup",
    action: { kind: "cleanup", actorIds: [id] },
  });
  assert.ok(run.accept({ kind: "receipt", id: "visit-1:cleanup" }));
  assert.equal(run.view().effect, undefined);
  assert.deepEqual(
    restoreWorldEvent(definition, "test-session", run.snapshot())?.view(),
    run.view(),
  );
});

test("guards prevent scheduling, presenting actions or advancing a wait in the wrong map or while busy", () => {
  const r = worldEventRun(verified(), "scope-1", "test-session");
  assert.equal(r.accept({ kind: "advance", context: context(10) }), false);
  assert.ok(r.accept({ kind: "validate" }));
  for (const contextValue of [
    context(20, { world: "hutong" }),
    context(20, { busy: true }),
    context(20, { flags: [] }),
    context(20, { previousFinish: 11 }),
  ])
    assert.equal(r.accept({ kind: "schedule", context: contextValue }), false);
  assert.ok(
    r.accept({
      kind: "schedule",
      context: context(20, { previousFinish: 10 }),
    }),
  );
  assert.equal(r.accept({ kind: "advance", context: context(19) }), false);
  assert.equal(
    r.accept({ kind: "advance", context: context(21, { busy: true }) }),
    false,
  );
  assert.ok(r.accept({ kind: "cancel" }));
  assert.ok(r.accept({ kind: "cleanup" }));
  assert.equal(r.view().effect?.action.kind, "cleanup");
});

test("invalid definitions reject loops, unreachable steps, resources, portal mutation and use-before-spawn", () => {
  const variants: ((d: EventDefinition) => void)[] = [
    (d) => {
      d.steps.touch = {
        kind: "wait",
        ref: id,
        signal: "interaction",
        next: "place",
      };
    },
    (d) => {
      d.steps.never = { kind: "finish", outcome: "completed" };
    },
    (d) => {
      d.actors[0].asset = "https://not-an-asset.invalid/a";
    },
    (d) => {
      d.actors[0].x = 3.8;
      d.actors[0].y = 8.1;
    },
    (d) => {
      d.steps.place = {
        kind: "action",
        action: { kind: "despawn", actor: "back-hutong" },
        next: "touch",
      };
    },
    (d) => {
      d.steps.place = {
        kind: "action",
        action: { kind: "move", actor: id, at: { x: 6.7, y: 9.9 } },
        next: "touch",
      };
    },
    (d) => {
      d.steps.quiz = {
        kind: "wait",
        signal: "correct-answer",
        ref: "unregistered-exam",
        next: "reward",
      };
    },
    (d) => {
      d.steps.reward = {
        kind: "action",
        action: { kind: "spawn", actor: id },
        next: "resolve",
      };
    },
  ];
  for (const variant of variants) {
    const raw = example();
    variant(raw);
    assert.equal(compileWorldEvent(raw, resources), undefined);
  }
});

test("corrupt or out-of-scope saves and definition edits fail closed", () => {
  const { definition, run } = scheduled();
  const snapshot = run.snapshot();
  assert.equal(
    restoreWorldEvent(definition, "other-session", snapshot),
    undefined,
  );
  assert.equal(
    restoreWorldEvent(definition, "test-session", {
      ...snapshot,
      world: "hutong",
    }),
    undefined,
  );
  assert.equal(
    restoreWorldEvent(definition, "test-session", {
      ...snapshot,
      journal: [{ kind: "receipt", id: "never-issued" }],
    }),
    undefined,
  );
  const edited = example();
  edited.steps.resolve = { kind: "finish", outcome: "cancelled" };
  assert.equal(
    restoreWorldEvent(
      compileWorldEvent(edited, resources)!,
      "test-session",
      snapshot,
    ),
    undefined,
  );
});

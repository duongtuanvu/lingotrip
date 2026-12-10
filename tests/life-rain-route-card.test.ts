import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  lifeRainCard as event,
  openLifeRainCard,
  signalLifeRainCard,
} from "../packages/core/life-rain-route-card.ts";

const tick = 8 * 1440 + 12 * 60;
const wet = {
  scope: {
    mode: "life",
    preview: true,
    destination: "china",
    world: "dongcheng",
  },
  clock: createLifeClock(tick),
  busy: false,
  actor: {
    id: event.recipient,
    world: event.world,
    settled: true,
    at: event.shelter,
  },
} as const;

test("only a rainy eligible Life session with the actual sheltered actor may offer a card", () => {
  assert.equal(openLifeRainCard(wet)?.instance, "rain-card-9-2");
  assert.equal(openLifeRainCard({ ...wet, busy: true }), undefined);
  assert.equal(
    openLifeRainCard({ ...wet, actor: { ...wet.actor, settled: false } }),
    undefined,
  );
  assert.equal(
    openLifeRainCard({ ...wet, actor: { ...wet.actor, id: "lam" } }),
    undefined,
  );
  assert.equal(
    openLifeRainCard({
      ...wet,
      actor: { ...wet.actor, at: { x: 10.7, y: 5.7 } },
    }),
    undefined,
  );
  assert.equal(
    openLifeRainCard({ ...wet, scope: { ...wet.scope, mode: "travel" } }),
    undefined,
  );
  assert.equal(
    openLifeRainCard({ ...wet, scope: { ...wet.scope, preview: false } }),
    undefined,
  );
  assert.equal(
    openLifeRainCard({ ...wet, clock: createLifeClock(tick - 15) }),
    undefined,
  );
  assert.equal(
    openLifeRainCard({ ...wet, previousFinish: tick - 359 }),
    undefined,
  );
  assert.ok(openLifeRainCard({ ...wet, previousFinish: tick - 360 }));
});

test("one optional card restores its stage, rejects the wrong signal, and ends without a payout", () => {
  const start = openLifeRainCard(wet)!;
  const initial = start.run.view().effect!;
  assert.equal(initial.action.kind, "spawn");
  assert.equal(start.run.accept({ kind: "receipt", id: initial.id }), true);
  assert.equal(start.run.accept({ kind: "receipt", id: initial.id }), false);
  assert.equal(
    start.run.accept({ kind: "advance", context: start.context }),
    true,
  );
  const first = openLifeRainCard(
    wet,
    JSON.parse(JSON.stringify(start.run.snapshot())),
  )!;
  assert.equal(first.run.view().cursor, "read-card");
  assert.equal(
    first.run.accept({
      kind: "signal",
      signal: "interaction",
      ref: event.recipient,
      context: first.context,
    }),
    false,
  );
  assert.equal(
    first.run.accept({
      kind: "signal",
      signal: "interaction",
      ref: event.objectId,
      context: first.context,
    }),
    true,
  );
  assert.equal(
    first.run.accept({ kind: "advance", context: first.context }),
    true,
  );
  assert.equal(
    first.run.accept({
      kind: "signal",
      signal: "correct-answer",
      ref: "unrelated",
      context: first.context,
    }),
    false,
  );
  assert.equal(
    first.run.accept({
      kind: "signal",
      signal: "correct-answer",
      ref: event.exercise,
      context: first.context,
    }),
    true,
  );
  assert.equal(
    first.run.accept({ kind: "advance", context: first.context }),
    true,
  );
  const pickup = first.run.view().effect!;
  assert.equal(pickup.action.kind, "despawn");
  assert.equal(first.run.accept({ kind: "receipt", id: pickup.id }), true);
  assert.equal(
    first.run.accept({ kind: "advance", context: first.context }),
    true,
  );
  assert.equal(
    first.run.accept({
      kind: "signal",
      signal: "interaction",
      ref: event.recipient,
      context: first.context,
    }),
    true,
  );
  assert.equal(
    first.run.accept({ kind: "advance", context: first.context }),
    true,
  );
  assert.equal(first.run.view().outcome, "completed");
  assert.equal(first.run.view().effect, undefined);
  assert.equal(first.run.accept({ kind: "cleanup" }), true);
  const cleanup = first.run.view().effect!;
  assert.equal(cleanup.action.kind, "cleanup");
  assert.equal(first.run.accept({ kind: "receipt", id: cleanup.id }), true);
  const terminal = openLifeRainCard(wet, first.run.snapshot())!;
  assert.equal(terminal.run.view().outcome, "completed");
  assert.equal(terminal.run.view().effect, undefined);
});

test("declining does not create a reward; corrupted or expired restores do not re-offer", () => {
  const start = openLifeRainCard(wet)!;
  assert.equal(start.run.accept({ kind: "cancel" }), true);
  assert.equal(start.run.accept({ kind: "cleanup" }), true);
  assert.equal(start.run.view().effect?.action.kind, "cleanup");
  const saved = start.run.snapshot();
  assert.equal(openLifeRainCard(wet, saved)?.run.view().outcome, "cancelled");
  assert.equal(openLifeRainCard(wet, { ...saved, version: 2 }), undefined);
  assert.equal(
    openLifeRainCard(wet, { ...saved, session: "travel-dongcheng" }),
    undefined,
  );
  assert.equal(
    openLifeRainCard({ ...wet, clock: createLifeClock(tick + 6 * 60) }, saved),
    undefined,
  );
});

test("the host interaction uses fresh scene proximity and the one curated correct answer", () => {
  const { run, context } = openLifeRainCard(wet)!;
  const effect = run.view().effect!;
  assert.equal(run.accept({ kind: "receipt", id: effect.id }), true);
  assert.equal(run.accept({ kind: "advance", context }), true);
  assert.equal(
    signalLifeRainCard(run, wet, { x: 10.7, y: 5.7 }, { kind: "read" }),
    false,
  );
  assert.equal(
    signalLifeRainCard(run, wet, event.card, { kind: "read" }),
    true,
  );
  assert.equal(run.accept({ kind: "advance", context }), true);
  assert.equal(
    signalLifeRainCard(run, wet, event.card, {
      kind: "answer",
      option: "mei-at-office",
    }),
    false,
  );
  assert.equal(run.view().cursor, "interpret-card");
  assert.equal(
    signalLifeRainCard(run, wet, event.card, {
      kind: "answer",
      option: "li-at-shelter",
    }),
    true,
  );
  assert.equal(run.accept({ kind: "advance", context }), true);
  const pickup = run.view().effect!;
  assert.equal(run.accept({ kind: "receipt", id: pickup.id }), true);
  assert.equal(run.accept({ kind: "advance", context }), true);
  assert.equal(
    signalLifeRainCard(
      run,
      { ...wet, actor: { ...wet.actor, settled: false } },
      event.shelter,
      { kind: "return" },
    ),
    false,
  );
  assert.equal(
    signalLifeRainCard(run, wet, { x: 11.65, y: 5.7 }, { kind: "return" }),
    false,
  );
  assert.equal(
    signalLifeRainCard(run, wet, event.shelter, { kind: "return" }),
    true,
  );
});

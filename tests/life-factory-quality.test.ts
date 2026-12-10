import assert from "node:assert/strict";
import test from "node:test";
import {
  createLifeClock,
  LIFE_MINUTES_PER_DAY,
} from "../packages/core/life-clock.ts";
import {
  advanceFactoryQuality,
  decodeFactoryQualityCompletion,
  factoryQualityDay,
  factoryQualitySample,
  factoryQualityTargets,
  type FactoryQualityAction,
  type FactoryQualityAttempt,
} from "../packages/core/life-factory-quality.ts";
const { world, supervisor, bench } = factoryQualityTargets;
const context = { mode: "life", destination: "china", world, role: "factory" };
const at = (day: number, hour: number, minute = 0) =>
  createLifeClock((day - 1) * LIFE_MINUTES_PER_DAY + hour * 60 + minute);
const clock = at(1, 8);
const receive = { type: "receive", at: supervisor } as const;
const report = {
  type: "report",
  at: supervisor,
  total: 4,
  mismatches: 1,
  mismatchedBox: 1,
  reason: "wrong-label-color",
  wording: "standard",
} as const satisfies FactoryQualityAction;
function run(
  attempt: FactoryQualityAttempt | null,
  action: FactoryQualityAction,
) {
  return advanceFactoryQuality(context, clock, null, attempt, action);
}
function inspected() {
  const initial = run(null, receive);
  assert.equal(initial.state, "progress");
  let attempt = initial.attempt;
  for (const box of [4, 2, 1, 3] as const) {
    const next = run(attempt, { type: "inspect", at: bench, box });
    assert.equal(next.state, "progress");
    assert.equal("completion" in next, false);
    attempt = next.attempt;
  }
  return attempt;
}
test("same-day sample has four intact boxes and one stable wrong label", () => {
  for (const day of [1, 2, 3, 4, 5, 8]) {
    const sample = factoryQualitySample(day);
    assert(sample);
    assert.equal(sample.length, 4);
    assert.equal(sample.filter((row) => row.label.zh === "红色").length, 3);
    assert.deepEqual(
      sample.filter((row) => row.label.zh === "蓝色").map((row) => row.box),
      [1 + ((day - 1) % 4)],
    );
    assert.deepEqual(factoryQualitySample(day), sample);
  }
  assert.equal(factoryQualitySample(6), undefined);
});
test("only the Beijing Life role, location and current weekday shift match", () => {
  assert.equal(factoryQualityDay(context, at(1, 7, 59)), undefined);
  assert.equal(factoryQualityDay(context, clock), 1);
  assert.equal(factoryQualityDay(context, at(1, 11, 59)), 1);
  assert.equal(factoryQualityDay(context, at(1, 12)), undefined);
  assert.equal(factoryQualityDay(context, at(6, 9)), undefined);
  for (const invalid of [
    { ...context, mode: "travel" },
    { ...context, destination: "uk" },
    { ...context, world: "hotel" },
    { ...context, role: "logistics" },
  ])
    assert.equal(
      advanceFactoryQuality(invalid, clock, null, null, receive).state,
      "closed",
    );
});
test("Lin starts the lesson; the bench marks each actual carton at most once", () => {
  assert.equal(
    run(null, { type: "inspect", at: bench, box: 1 }).state,
    "stale",
  );
  assert.equal(run(null, { ...receive, at: bench }).state, "stale");
  const first = run(null, receive);
  assert.equal(first.state, "progress");
  assert.equal(run(first.attempt, report).state, "inspect-first");
  assert.equal(
    run(first.attempt, { type: "inspect", at: supervisor, box: 1 }).state,
    "stale",
  );
  const next = run(first.attempt, { type: "inspect", at: bench, box: 1 });
  assert.equal(next.state, "progress");
  assert.equal(
    run(next.attempt, { type: "inspect", at: bench, box: 1 }).state,
    "already-inspected",
  );
  assert.equal(next.attempt.inspectedMask, 1);
});
test("wrong counts, box, reason or endpoint never save; both correct phrasings do", () => {
  const a = inspected();
  const snapshot = structuredClone(a);
  assert.equal(run(a, { ...report, mismatches: 2 }).state, "wrong-count");
  assert.equal(run(a, { ...report, total: 5 }).state, "wrong-count");
  assert.equal(run(a, { ...report, mismatchedBox: 2 }).state, "wrong-box");
  assert.equal(
    run(a, { ...report, reason: "damaged-box" }).state,
    "wrong-reason",
  );
  assert.equal(run(a, { ...report, at: bench }).state, "stale");
  const result = run(a, report);
  assert.deepEqual(result, {
    state: "completed",
    completion: { version: 1, day: 1, stage: "reported" },
  });
  assert.deepEqual(run(a, { ...report, wording: "alternative" }), result);
  assert.deepEqual(a, snapshot);
});
test("reload and stale snapshots cannot overwrite a completed report", () => {
  const a = inspected(),
    saved = run(a, report);
  assert.equal(saved.state, "completed");
  const record = JSON.parse(JSON.stringify(saved.completion));
  assert.deepEqual(decodeFactoryQualityCompletion(record), saved.completion);
  assert.equal(
    advanceFactoryQuality(context, clock, record, a, report).state,
    "already-reported",
  );
  assert.equal(
    advanceFactoryQuality(context, at(2, 8), record, a, report).state,
    "stale",
  );
  assert.equal(
    advanceFactoryQuality(context, at(2, 8), record, null, receive).state,
    "progress",
  );
  assert.equal(
    advanceFactoryQuality(context, clock, { version: 2 }, null, receive).state,
    "unavailable",
  );
  assert.equal(
    advanceFactoryQuality(context, clock, { ...record, day: 2 }, null, receive)
      .state,
    "unavailable",
  );
});

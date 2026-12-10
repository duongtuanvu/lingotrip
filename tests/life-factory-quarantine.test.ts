import assert from "node:assert/strict";
import test from "node:test";
import {
  createLifeClock,
  LIFE_MINUTES_PER_DAY,
} from "../packages/core/life-clock.ts";
import { factoryQualitySample } from "../packages/core/life-factory-quality.ts";
import {
  advanceFactoryQuarantine,
  decodeFactoryQuarantine,
  factoryQuarantineBox,
  factoryQuarantineLanguage,
  factoryQuarantineTargets,
  type FactoryQuarantineAction,
  type FactoryQuarantineRecord,
} from "../packages/core/life-factory-quarantine.ts";

const { world, supervisor, bench, zone } = factoryQuarantineTargets;
const scope = { mode: "life", destination: "china", role: "factory", world };
const at = (day: number, hour: number) =>
  createLifeClock((day - 1) * LIFE_MINUTES_PER_DAY + hour * 60);
const done = (day: number) => ({ version: 1, day, stage: "reported" }) as const;
const receive = { type: "receive", at: supervisor } as const;
const report = {
  type: "report",
  at: supervisor,
  decision: "ask-supervisor",
  wording: "report",
} as const;
const run = (
  saved: FactoryQuarantineRecord | null,
  action: FactoryQuarantineAction,
  day = 3,
) => advanceFactoryQuarantine(scope, at(day, 8), done(day), saved, action);

function parked() {
  const accepted = run(null, receive);
  assert.equal(accepted.state, "progress");
  const carrying = run(accepted.value, { type: "pick", at: bench, box: 3 });
  assert.equal(carrying.state, "progress");
  const result = run(carrying.value, { type: "park", at: zone });
  assert.equal(result.state, "progress");
  return result.value;
}
test("only canonical H15 completion from the same active Life shift qualifies", () => {
  for (const input of [
    null,
    done(2),
    done(4),
    { ...done(3), version: 2 },
    { ...done(3), stage: "received" },
  ])
    assert.equal(
      advanceFactoryQuarantine(scope, at(3, 8), input, null, receive).state,
      "prerequisite",
    );
  assert.equal(
    advanceFactoryQuarantine(scope, at(3, 12), done(3), null, receive).state,
    "closed",
  );
  assert.equal(
    advanceFactoryQuarantine(
      { ...scope, mode: "travel" },
      at(3, 8),
      done(3),
      null,
      receive,
    ).state,
    "closed",
  );
  assert.equal(
    advanceFactoryQuarantine(
      { ...scope, role: "office" },
      at(3, 8),
      done(3),
      null,
      receive,
    ).state,
    "closed",
  );
  assert.equal(run(null, receive).state, "progress");
});
test("the mislabelled slot is the H15 carton and wrong choices never move it", () => {
  for (const day of [1, 2, 3, 4, 5, 8]) {
    assert.equal(
      factoryQuarantineBox(day),
      factoryQualitySample(day)?.find((x) => x.label.zh === "蓝色")?.box,
    );
  }
  assert.equal(factoryQuarantineBox(6), undefined);
  assert.equal(run(null, { type: "pick", at: bench, box: 3 }).state, "stale");
  assert.equal(run(null, { ...receive, at: bench }).state, "stale");
  const accepted = run(null, receive);
  assert.equal(accepted.state, "progress");
  const original = structuredClone(accepted.value);
  assert.deepEqual(run(accepted.value, { type: "pick", at: bench, box: 1 }), {
    state: "wrong-box",
  });
  assert.deepEqual(accepted.value, original);
});
test("players must physically park the chosen carton before an escalation", () => {
  const accepted = run(null, receive);
  assert.equal(accepted.state, "progress");
  assert.equal(run(accepted.value, report).state, "park-first");
  const carrying = run(accepted.value, { type: "pick", at: bench, box: 3 });
  assert.equal(carrying.state, "progress");
  assert.equal(run(carrying.value, report).state, "park-first");
  assert.equal(run(carrying.value, { type: "park", at: bench }).state, "stale");
  assert.equal(
    run(carrying.value, { type: "pick", at: bench, box: 3 }).state,
    "stale",
  );
  assert.equal(parked().stage, "parked");
});
test("release and relabel keep the carton parked; only the two correct reports advance", () => {
  const saved = parked(),
    original = structuredClone(saved);
  assert.deepEqual(run(saved, { ...report, decision: "release" }), {
    state: "hold-do-not-release",
  });
  assert.deepEqual(run(saved, { ...report, decision: "relabel" }), {
    state: "hold-do-not-relabel",
  });
  assert.equal(run(saved, { ...report, at: zone }).state, "stale");
  const result = run(saved, report);
  assert.deepEqual(result, {
    state: "progress",
    value: { ...original, stage: "reported" },
  });
  assert.deepEqual(
    run(saved, { ...report, wording: "alternateReport" }),
    result,
  );
  assert.match(factoryQuarantineLanguage.report.vi, /một thùng giấy/);
  assert.deepEqual(saved, original);
});
test("rejects malformed/future saves, remains idempotent after reload and needs fresh H15 tomorrow", () => {
  const saved = parked(),
    result = run(saved, report);
  assert.equal(result.state, "progress");
  const reloaded: FactoryQuarantineRecord = JSON.parse(
    JSON.stringify(result.value),
  );
  assert.equal(run(reloaded, report).state, "already-reported");
  assert.equal(
    run({ ...reloaded, day: 4, box: 4 }, receive).state,
    "unavailable",
  );
  assert.equal(run({ ...reloaded, box: 1 }, receive).state, "unavailable");
  assert.equal(decodeFactoryQuarantine({ ...reloaded, day: 6 }), undefined);
  assert.equal(
    advanceFactoryQuarantine(scope, at(4, 8), done(3), reloaded, receive).state,
    "prerequisite",
  );
  assert.deepEqual(run(reloaded, receive, 4), {
    state: "progress",
    value: { version: 1, day: 4, box: 4, stage: "received" },
  });
});

import assert from "node:assert/strict";
import test from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  factoryNpcDesiredRegion,
  finishFactoryNpcTransfer,
  loadFactoryNpcRegion,
  readFactoryNpcTransfer,
} from "../packages/core/life-factory-npc-handoff.ts";
import { lifeFactory as factory } from "../packages/core/life-factory-world.ts";

const scope = { mode: "life", destination: "china" };
const indoor = factory.world;
const street = factory.street;
const time = (day: number, hour: number, minute = 0) =>
  createLifeClock((day - 1) * 1440 + hour * 60 + minute);
const outing = time(1, 13, 10);
const exit = { portalId: factory.exit, at: factory.approaches.exit };
const entry = { portalId: factory.door, at: factory.doorstep };

test("only the weekday 13:00–13:29 logical window schedules a Dongcheng outing", () => {
  for (const [day, h, m, expected] of [
    [1, 12, 59, indoor],
    [1, 13, 0, street],
    [5, 13, 29, street],
    [1, 13, 30, indoor],
    [6, 13, 0, indoor],
    [7, 13, 0, indoor],
    [8, 8, 0, indoor],
  ] as const)
    assert.equal(factoryNpcDesiredRegion(time(day, h, m)), expected);
  assert.equal(
    factoryNpcDesiredRegion({ version: 2, elapsedMinutes: 780 }),
    undefined,
  );
});

test("observed departure must reach the existing paired portal and appears in only the returned region", () => {
  const plan = readFactoryNpcTransfer(scope, outing, indoor, indoor)!;
  assert.deepEqual(plan, {
    npcId: "lin",
    from: indoor,
    to: street,
    portalId: factory.exit,
    target: factory.approaches.exit,
    entrance: factory.doorstep,
  });
  assert.equal(
    finishFactoryNpcTransfer(scope, outing, indoor, indoor, {
      ...exit,
      at: { x: 4.5, y: 6.65 },
    }),
    undefined,
  );
  assert.equal(
    finishFactoryNpcTransfer(scope, outing, indoor, indoor, {
      ...exit,
      portalId: "other-exit",
    }),
    undefined,
  );
  assert.equal(
    finishFactoryNpcTransfer(scope, outing, indoor, street, exit),
    undefined,
  );
  const departed = finishFactoryNpcTransfer(
    scope,
    outing,
    indoor,
    indoor,
    exit,
  )!;
  assert.equal(departed.to, street);
  assert.equal(
    finishFactoryNpcTransfer(scope, outing, departed.to, indoor, exit),
    undefined,
  );
});

test("return path uses factory street door, and stale/pause arrivals never transfer", () => {
  const after = time(1, 13, 30);
  assert.equal(
    finishFactoryNpcTransfer(scope, after, indoor, indoor, exit),
    undefined,
  );
  assert.equal(
    finishFactoryNpcTransfer(scope, outing, indoor, indoor, exit, true),
    undefined,
  );
  assert.equal(
    finishFactoryNpcTransfer(scope, outing, indoor, indoor, {
      ...exit,
      at: { x: NaN, y: 7.1 },
    }),
    undefined,
  );
  const target = readFactoryNpcTransfer(scope, after, street, street)!;
  assert.deepEqual(target, {
    npcId: "lin",
    from: street,
    to: indoor,
    portalId: factory.door,
    target: factory.doorstep,
    entrance: factory.approaches.exit,
  });
  assert.equal(
    finishFactoryNpcTransfer(scope, after, street, street, entry)?.to,
    indoor,
  );
});

test("scene load distinguishes tracked observed movement from unobserved placement and preserves active H15 access", () => {
  assert.equal(loadFactoryNpcRegion(scope, outing, indoor), indoor);
  assert.equal(loadFactoryNpcRegion(scope, outing), street);
  assert.equal(loadFactoryNpcRegion(scope, time(2, 8)), indoor);
  assert.equal(loadFactoryNpcRegion(scope, null), indoor);
  assert.equal(loadFactoryNpcRegion(scope, null, street), street);
  assert.equal(readFactoryNpcTransfer(scope, null, street, street), undefined);
  for (const outside of [
    { mode: "travel", destination: "china" },
    { mode: "life", destination: "uk" },
  ]) {
    assert.equal(loadFactoryNpcRegion(outside, outing), undefined);
    assert.equal(
      readFactoryNpcTransfer(outside, outing, indoor, indoor),
      undefined,
    );
  }
});

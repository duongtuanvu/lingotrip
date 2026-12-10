import assert from "node:assert/strict";
import { test } from "node:test";
import { createLifeClock } from "../packages/core/life-clock.ts";
import {
  advanceLogisticsDestination,
  deliveryLabel,
  logisticsDestinationTargets as targets,
  nearLogisticsDestinationCart,
  readLogisticsDestination,
  type LogisticsDestinationAction,
} from "../packages/core/life-logistics-destination.ts";
import { worldById } from "../packages/core/content.ts";
import { canStand, route } from "../packages/core/world.ts";
import { designMarketFloor } from "../apps/web/src/market-floor-plan.ts";
import { advanceLogisticsCareer } from "../apps/web/src/life-logistics-career.ts";
import {
  advanceLogisticsException,
  exceptionKey,
} from "../apps/web/src/life-logistics-exception.ts";
import {
  inspectLogisticsDestination,
  logisticsDestinationKey,
  writeLogisticsDestination,
} from "../apps/web/src/life-logistics-destination-storage.ts";
import {
  applyLogistics,
  claimLogisticsWage,
} from "../apps/web/src/life-logistics-storage.ts";

const scope = {
  destination: "china",
  world: "market",
  role: "logistics",
} as const;
const day1 = createLifeClock(480);
const day2 = createLifeClock(1440 + 480);
const receive = { type: "receive", at: targets.manager } as const;
const verify = {
  type: "verify",
  at: targets.bench,
  choice: deliveryLabel.correct,
} as const;
const stage = {
  type: "stage",
  at: targets.cart,
  position: targets.cartApproach,
} as const;
const confirm = { type: "confirm", at: targets.manager } as const;

test("dispatch label verification requires H08 approval; wrong destination and recipient are distinct and do not advance", () => {
  let saved: unknown = null;
  const apply = (action: LogisticsDestinationAction) => {
    const result = advanceLogisticsDestination(
      scope,
      day1,
      true,
      1,
      saved,
      action,
    );
    if (result.state === "saved") saved = result.value;
    return result.state;
  };
  assert.equal(
    readLogisticsDestination(scope, day1, false, null).state,
    "locked",
  );
  assert.equal(
    advanceLogisticsDestination(scope, day1, false, 1, null, receive).state,
    "locked",
  );
  assert.equal(
    advanceLogisticsDestination(
      { ...scope, role: "retail" },
      day1,
      true,
      1,
      null,
      receive,
    ).state,
    "closed",
  );
  assert.equal(
    advanceLogisticsDestination(
      scope,
      createLifeClock(720),
      true,
      1,
      null,
      receive,
    ).state,
    "closed",
  );
  assert.equal(apply(receive), "saved");
  assert.equal(apply(stage), "stale");
  assert.equal(apply(confirm), "stale");
  assert.equal(
    apply({ ...verify, choice: "dongsi-02-zhou-li" }),
    "wrong-recipient",
  );
  assert.equal(
    apply({ ...verify, choice: "dongsi-01-zhou-min" }),
    "wrong-counter",
  );
  assert.equal(
    apply({ ...verify, choice: "beihai-02-zhou-min" }),
    "wrong-station",
  );
  assert.equal((saved as { stage: string }).stage, "requested");
  assert.equal(apply(verify), "saved");
  assert.equal(apply(confirm), "stale");
  assert.equal(apply({ ...stage, position: { x: 0, y: 0 } }), "not-at-cart");
  assert.equal(
    apply({ ...stage, position: { x: Infinity, y: NaN } }),
    "not-at-cart",
  );
  assert.equal(apply(stage), "saved");
  assert.equal(apply(confirm), "saved");
  assert.equal(apply(confirm), "stale");
  assert.equal(apply(receive), "stale");
});

test("the chosen cart approach is physically reachable from the Market packing station", () => {
  const market = designMarketFloor(worldById.get("market")!);
  const cart = market.entities.find((e) => e.id === targets.cart);
  assert(cart);
  assert.equal(canStand(market, targets.cartApproach), true);
  assert.equal(canStand(market, cart), false);
  const bench = market.navigation?.approaches[targets.bench];
  assert(bench);
  const path = route(market, bench, targets.cartApproach, 0.11);
  assert(path.length > 0);
  assert(nearLogisticsDestinationCart(path.at(-1)!));
});

test("next-shift continuation stays valid; corrupt and future ticket records are not accepted", () => {
  const first = advanceLogisticsDestination(
    scope,
    day1,
    true,
    1,
    null,
    receive,
  );
  assert(first.state === "saved");
  assert.equal(
    advanceLogisticsDestination(scope, day2, true, 1, first.value, verify)
      .state,
    "closed",
  );
  assert.equal(
    advanceLogisticsDestination(scope, day2, true, 2, first.value, verify)
      .state,
    "saved",
  );
  for (const item of [
    { ...first.value, version: 2 },
    { ...first.value, label: "other-ticket" },
    { ...first.value, stage: "sent" },
    { ...first.value, startedDay: 3 },
  ]) {
    assert.equal(
      readLogisticsDestination(scope, day2, true, item).state,
      "unavailable",
    );
  }
});

test("storage validates H08 appointment and approval; writes only the independent destination ticket", async () => {
  const values = new Map([
    ["lingotrip:rpg:inventory:beijing:v1", "untouched-travel"],
  ]);
  const io = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
  const locks = {
    request: async (_: string, callback: () => unknown) => callback(),
  } as Pick<LockManager, "request">;
  assert.equal(inspectLogisticsDestination(scope, io).state, "locked");
  values.set(exceptionKey, JSON.stringify({ version: 1, stage: "approved" }));
  assert.equal(inspectLogisticsDestination(scope, io).state, "locked");
  values.delete(exceptionKey);
  await applyLogistics(scope, { type: "accept", at: "sun" }, 1, io, locks);
  await applyLogistics(
    scope,
    { type: "label", at: "packing-station", choice: "daily-salt" },
    1,
    io,
    locks,
  );
  await applyLogistics(scope, { type: "handoff", at: "sun" }, 1, io, locks);
  assert.equal(await claimLogisticsWage(scope, 1, io, locks), "paid");
  await advanceLogisticsCareer(scope, "sun", "accept", undefined, io, locks);
  await advanceLogisticsCareer(
    scope,
    "market-scale",
    "confirm",
    "order",
    io,
    locks,
  );
  await advanceLogisticsCareer(scope, "sun", "finish", undefined, io, locks);
  await advanceLogisticsException(scope, "sun", "accept", undefined, io, locks);
  await advanceLogisticsException(
    scope,
    "packing-station",
    "hold",
    "weight",
    io,
    locks,
  );
  await advanceLogisticsException(
    scope,
    "market-scale",
    "check",
    "500",
    io,
    locks,
  );
  assert.equal(inspectLogisticsDestination(scope, io).state, "locked");
  assert.equal(
    await advanceLogisticsException(
      scope,
      "sun",
      "approve",
      undefined,
      io,
      locks,
    ),
    "saved",
  );
  const original = new Map(values);
  assert.equal(inspectLogisticsDestination(scope, io).state, "offered");
  assert.equal(
    (await writeLogisticsDestination(scope, 1, receive, io, undefined)).state,
    "unavailable",
  );
  for (const action of [receive, verify, stage, confirm])
    assert.equal(
      (await writeLogisticsDestination(scope, 1, action, io, locks)).state,
      "saved",
    );
  assert.equal(
    (await writeLogisticsDestination(scope, 1, confirm, io, locks)).state,
    "stale",
  );
  const view = inspectLogisticsDestination(scope, io);
  assert(view.state === "active" && view.ticket.stage === "confirmed");
  values.delete(logisticsDestinationKey);
  assert.deepEqual(values, original);
  values.set(logisticsDestinationKey, "not-json");
  assert.equal(
    (await writeLogisticsDestination(scope, 1, receive, io, locks)).state,
    "unavailable",
  );
  assert.equal(values.get(logisticsDestinationKey), "not-json");
});

import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import { createMarketPilot } from "../apps/web/src/market-pilot.ts";
import { createMarketRuleEvent } from "../apps/web/src/market-rule-event.ts";

const market = worldById.get("market")!;
const card = "dyn:market-tasting-card";
function createMemory() {
  const cache = new Map<string, string>();
  return {
    getItem: (key: string) => cache.get(key) ?? null,
    setItem: (key: string, value: string) => cache.set(key, value),
    removeItem: (key: string) => {
      cache.delete(key);
    },
  };
}
function open(store = createMemory()) {
  const { registry } = createMarketPilot(market, null, () => {});
  const event = createMarketRuleEvent(registry, store);
  return { registry, event, store };
}

test("market event runs a declarative spawn, resumes waiting, then cleans up once", () => {
  const store = createMemory();
  let { registry, event } = open(store);
  assert.equal(registry.get(card), undefined);
  assert.equal(event.interaction("fruit-sample", true), false);
  assert.equal(event.interaction("other", false), false);
  assert.ok(event.interaction("fruit-sample", false));
  assert.equal(registry.get(card)?.label, "Thẻ thử trái cây");
  ({ registry, event } = open(store));
  const target = registry.interactionTargets().find((e) => e.id === card)!;
  assert.ok(target);
  assert.match(event.read(target)?.message ?? "", /một miếng trái cây/);
  assert.ok(event.interaction(card, false));
  assert.equal(registry.get(card), undefined);
  assert.equal(event.interaction(card, false), false);
  const restored = open(store);
  assert.equal(restored.registry.get(card), undefined);
  assert.equal(restored.event.interaction("fruit-sample", false), false);
});

test("leaving the market cleans an optional unfinished encounter and allows asking again", () => {
  const { registry, event, store } = open();
  assert.ok(event.interaction("fruit-sample", false));
  event.leave();
  assert.equal(registry.get(card), undefined);
  const revisited = open(store);
  assert.equal(revisited.registry.get(card), undefined);
  assert.ok(revisited.event.interaction("fruit-sample", false));
});

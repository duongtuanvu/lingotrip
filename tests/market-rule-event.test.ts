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

test("mixed labels require the correct term, relocate the parcel, and restore both waiting stages", () => {
  const parcel = "dyn:market-label-parcel";
  const store = createMemory();
  let { registry, event } = open(store);
  assert.ok(event.interaction("dry-goods", false));
  assert.equal(event.interaction("fruit-sample", false), false);
  assert.equal(registry.get(card), undefined);
  assert.equal(registry.get(parcel)?.x, 4.75);
  assert.equal(event.answer(parcel, "daily-salt"), undefined);
  event.interaction(parcel, false);
  ({ registry, event } = open(store));
  assert.equal(event.question(parcel)?.id, "market-salt-label");
  assert.equal(event.answer(card, "daily-salt"), undefined);
  assert.equal(event.answer(parcel, "daily-sugar")?.correct, false);
  assert.equal(registry.get(parcel)?.x, 4.75);
  assert.equal(event.answer(parcel, "daily-salt")?.correct, true);
  assert.equal(event.answer(parcel, "daily-salt"), undefined);
  assert.equal(registry.get(parcel)?.x, 11.75);
  ({ registry, event } = open(store));
  assert.equal(registry.get(parcel)?.x, 11.75);
  assert.equal(event.question(parcel), undefined);
  assert.match(
    event.read(registry.interactionTargets().find((row) => row.id === parcel)!)
      ?.message ?? "",
    /đã bàn giao xong/,
  );
  assert.ok(event.interaction(parcel, false));
  assert.equal(registry.get(parcel), undefined);
  ({ registry, event } = open(store));
  assert.equal(event.interaction("dry-goods", false), false);
  assert.equal(registry.get(parcel), undefined);
  assert.ok(event.interaction("fruit-sample", false));
});

test("dropped slip requires pickup and the right handoff; its inventory grant is idempotent", () => {
  const receipt = "slip-once:effect:reward";
  const slip = "dyn:market-dropped-slip";
  const store = createMemory();
  const granted = new Set<string>();
  function reopen() {
    const { registry } = createMarketPilot(market, null, () => {});
    const event = createMarketRuleEvent(
      registry,
      store,
      (item, count, effect) => {
        assert.equal(item, "delivery-slip-receipt");
        assert.equal(count, 1);
        assert.equal(effect, receipt);
        granted.add(effect);
        return true;
      },
    );
    return { registry, event };
  }
  let { registry, event } = reopen();
  assert.ok(event.interaction("market-scale", false));
  assert.ok(registry.get(slip));
  assert.equal(event.interaction("packing-station", false), false);
  assert.equal(granted.size, 0);
  assert.ok(event.interaction(slip, false));
  assert.equal(registry.get(slip), undefined);
  ({ registry, event } = reopen());
  assert.equal(registry.get(slip), undefined);
  assert.equal(event.interaction("dry-goods", false), false);
  assert.equal(granted.size, 0);
  assert.ok(event.interaction("packing-station", false));
  assert.match(
    event.takeHandoff("packing-station") ?? "",
    /nhận một biên nhận/,
  );
  assert.equal(event.takeHandoff("packing-station"), undefined);
  assert.equal(granted.size, 1);
  ({ event } = reopen());
  assert.equal(event.interaction("market-scale", false), false);
  assert.equal(event.interaction("packing-station", false), false);
  assert.equal(granted.size, 1);
});

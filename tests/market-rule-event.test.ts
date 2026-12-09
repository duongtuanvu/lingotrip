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
  assert.equal(event.interaction("packing-station", false), true);
  assert.ok(event.status()?.title.includes("giao nhầm"));
  assert.equal(granted.size, 1);
});

test("all ten market events compile; complete three gated chains and one independent event", () => {
  const store = createMemory();
  const granted = new Set<string>();
  function openWorld() {
    const { registry } = createMarketPilot(market, null, () => {});
    return {
      registry,
      event: createMarketRuleEvent(registry, store, (_item, _count, key) => {
        granted.add(key);
        return true;
      }),
    };
  }
  let { registry, event } = openWorld();
  assert.equal(new Set(event.ids).size, 10);
  const go = (id: string) => event.interaction(id, false);
  const reload = () => {
    ({ registry, event } = openWorld());
  };
  assert.equal(go("seasonal-fruit"), false);
  assert.equal(go("vegetable-crate"), false);
  assert.equal(go("packing-station"), false);
  // Tasting -> refill -> invitation.
  assert.ok(go("fruit-sample"));
  assert.ok(go(card));
  assert.ok(go("seasonal-fruit"));
  assert.ok(go("dyn:restock-sample-basket"));
  assert.equal(registry.get("dyn:restock-sample-basket")?.x, 10.75);
  reload();
  assert.equal(registry.get("dyn:restock-sample-basket")?.x, 10.75);
  assert.ok(go("dyn:restock-sample-basket"));
  assert.ok(go("fruit-sample"));
  assert.ok(go("dyn:sample-invitation"));
  assert.equal(
    event.answer("dyn:sample-invitation", "ask-price")?.correct,
    false,
  );
  assert.equal(event.answer("dyn:sample-invitation", "accept")?.correct, true);
  // Labels -> weight -> compare price and quantity.
  assert.ok(go("dry-goods"));
  assert.ok(go("dyn:market-label-parcel"));
  assert.equal(
    event.answer("dyn:market-label-parcel", "daily-salt")?.correct,
    true,
  );
  assert.ok(go("dyn:market-label-parcel"));
  assert.ok(go("vegetable-crate"));
  assert.ok(go("dyn:market-weight-check-card"));
  assert.equal(
    event.answer("dyn:market-weight-check-card", "half-kilo")?.correct,
    true,
  );
  assert.ok(go("market-scale"));
  assert.ok(go("fruit-crate"));
  assert.equal(go("dyn:market-quantity-sign"), false);
  assert.ok(go("dyn:market-unit-price-sign"));
  assert.ok(go("dyn:market-quantity-sign"));
  assert.equal(
    event.answer("dyn:market-quantity-sign", "twelve")?.correct,
    true,
  );
  // Slip -> wrong delivery -> one thank-you reward.
  assert.ok(go("market-scale"));
  assert.ok(go("dyn:market-dropped-slip"));
  assert.ok(go("packing-station"));
  assert.ok(go("packing-station"));
  assert.ok(go("dyn:market-crate-dry-goods"));
  assert.equal(go("sun"), false);
  assert.ok(go("dry-goods"));
  assert.ok(go("sun"));
  assert.ok(go("dyn:market-thank-you-card"));
  assert.deepEqual([...granted].sort(), [
    "market-courier-thanks-once:effect:reward",
    "slip-once:effect:reward",
  ]);
  // Standalone optional event cancels safely and can then be played.
  assert.ok(go("aromatics"));
  assert.ok(event.cancel());
  assert.equal(registry.get("dyn:market-umbrella-sleeve"), undefined);
  assert.ok(go("aromatics"));
  assert.ok(go("dyn:market-umbrella-sleeve"));
  assert.ok(go("sun"));
  reload();
  assert.equal(event.completed().length, 10);
  assert.equal(event.status(), undefined);
  assert.equal(granted.size, 2);
  assert.deepEqual(
    registry.visible().map(({ id }) => id),
    ["dyn:market-helper"],
  );
});

test("a canceled or missing prerequisite cannot unlock follow-up events", () => {
  const store = createMemory();
  const { event } = open(store);
  assert.ok(event.interaction("fruit-sample", false));
  assert.ok(event.cancel());
  assert.equal(event.interaction("seasonal-fruit", false), false);
  assert.ok(event.interaction("fruit-sample", false));
  assert.ok(event.interaction(card, false));
  assert.ok(event.interaction("seasonal-fruit", false));
  store.removeItem("lingotrip:rpg:market-tasting:beijing:v1");
  const reopened = open(store);
  assert.equal(reopened.registry.get("dyn:restock-sample-basket"), undefined);
  assert.equal(reopened.event.interaction("seasonal-fruit", false), false);
});

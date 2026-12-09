import assert from "node:assert/strict";
import test from "node:test";
import { fresh } from "../packages/core/profile.ts";
import {
  inspectInventory,
  type InventoryState,
} from "../packages/core/inventory.ts";
import { openAdventureInventory } from "../apps/web/src/experience-inventory.ts";
import { createMarketQuest } from "../apps/web/src/market-quest.ts";
import { createJourneySignals } from "../apps/web/src/journey-signals.ts";

test("a real market route resumes across sessions and the inventory grants one postcard", () => {
  const disk = new Map<string, string>();
  const storage = {
    getItem: (key: string) => disk.get(key) ?? null,
    setItem: (key: string, value: string) => disk.set(key, value),
  };
  const pos = { x: 7, y: 8 };
  function setup(serial: string) {
    let stock: InventoryState | undefined;
    const inventory = openAdventureInventory(
      fresh("market"),
      "beijing",
      storage,
      (next) => {
        stock = next;
      },
    )!;
    const journal = createMarketQuest(
      storage,
      () => serial,
      inventory.claimMarketPostcard,
      () => {},
    );
    const bus = createJourneySignals("beijing", serial);
    bus.subscribe(journal.observe);
    bus.visit("market", pos);
    return {
      journal,
      bus,
      collection: () =>
        inspectInventory(stock!).filter(({ line }) => line.item === "postcard"),
    };
  }
  const start = setup("first");
  assert.ok(start.journal.accept("market"));
  assert.match(
    start.journal.view("market").instruction || "",
    /Tôn Mỹ.*Hutong/,
  );
  assert.match(start.journal.hint("market", "sun") || "", /Về ngõ Hutong/);
  start.bus.interact("sun");
  assert.match(start.journal.view("market").next || "", /qua cổng/);
  start.bus.dispose();

  const restore = setup("second");
  assert.match(restore.journal.view("market").next || "", /qua cổng/);
  restore.bus.visit("hutong", pos);
  assert.equal(restore.journal.view("hutong").status, "completed");
  assert.equal(restore.journal.view("hutong").postcard, true);
  assert.equal(restore.collection().length, 1);
  assert.equal(restore.journal.reward(), true);
  assert.equal(restore.collection().length, 1);

  const again = setup("third");
  assert.equal(again.collection().length, 1);
  assert.equal(again.journal.view("market").canAccept, false);
  assert.equal(again.journal.view("hutong").canAccept, true);
});

test("going through the correct portal before asking and cancelled tasks do not grant a reward", () => {
  const b = createJourneySignals("beijing", "visit");
  let rewards = 0;
  const p = createMarketQuest(
    undefined,
    () => "visit",
    () => {
      rewards++;
      return true;
    },
    () => {},
  );
  b.subscribe(p.observe);
  b.visit("market", { x: 7, y: 8 });
  assert.ok(p.accept("market"));
  b.visit("hutong", { x: 8, y: 8 });
  assert.equal(p.view("hutong").status, "active");
  assert.ok(p.cancel());
  assert.equal(p.view("hutong").status, "cancelled");
  assert.equal(rewards, 0);
});

test("the available paper bag selects the recovery mechanism and its transactions finish the quest", () => {
  const session = "recovery-test";
  const bus = createJourneySignals("beijing", session);
  const profile = fresh("market");
  let stock: InventoryState | undefined;
  const inventory = openAdventureInventory(
    profile,
    "beijing",
    undefined,
    (state) => {
      stock = state;
    },
    bus.marketAction,
  )!;
  const quest = createMarketQuest(
    undefined,
    () => session,
    inventory.claimMarketPostcard,
    () => {},
    () => inventory.loadMarket().step,
  );
  bus.subscribe(quest.observe);
  bus.visit("market", profile.position);
  assert.ok(inventory.advanceMarket("search"));
  assert.ok(quest.accept("market"));
  assert.match(quest.view("market").instruction || "", /túi giấy.*Tiểu Hà/);
  bus.interact("dyn:market-helper");
  assert.match(quest.view("market").next || "", /nhặt chiếc túi giấy/);
  assert.ok(inventory.advanceMarket("return"));
  assert.match(quest.view("market").next || "", /mang chiếc túi giấy/);
  assert.ok(inventory.advanceMarket("done"));
  assert.equal(quest.view("market").status, "completed");
  assert.equal(
    inspectInventory(stock!).filter(({ line }) => line.item === "postcard")
      .length,
    1,
  );
  assert.equal(inventory.advanceMarket("done"), false);
  assert.ok(quest.reward());
  assert.equal(
    inspectInventory(stock!).filter(({ line }) => line.item === "postcard")
      .length,
    1,
  );
});

test("the market conversation quest requires its real scenario and pays once", () => {
  const b = createJourneySignals("beijing", "visit");
  const profile = fresh("market");
  let stock: InventoryState | undefined;
  const inventory = openAdventureInventory(
    profile,
    "beijing",
    undefined,
    (state) => {
      stock = state;
    },
  )!;
  const p = createMarketQuest(
    undefined,
    () => "visit",
    inventory.claimMarketPostcard,
    () => {},
  );
  b.subscribe(p.observe);
  b.visit("market", profile.position);
  assert.ok(p.accept("market", true));
  b.interact("sun");
  b.completeConversation("sun", "other-scenario");
  assert.equal(p.view("market").status, "active");
  b.completeConversation("sun", "market-apples-v1");
  b.completeConversation("sun", "market-apples-v1");
  assert.equal(p.view("market").status, "completed");
  assert.equal(
    inspectInventory(stock!).filter(({ line }) => line.item === "postcard")
      .length,
    1,
  );
});

test("buying apples uses the authored price, finite stock and exact quest quantity", () => {
  const b = createJourneySignals("beijing", "visit");
  const profile = fresh("market");
  let stock: InventoryState | undefined;
  const i = openAdventureInventory(
    profile,
    "beijing",
    undefined,
    (state) => {
      stock = state;
    },
    undefined,
    b.marketPurchase,
  )!;
  const p = createMarketQuest(
    undefined,
    () => "visit",
    i.claimMarketPostcard,
    () => {},
    undefined,
    () => i.canBuyMarketApples(2),
  );
  b.subscribe(p.observe);
  b.visit("market", profile.position);
  assert.ok(p.accept("market", "buy"));
  b.interact("sun");
  assert.equal(i.buyMarketApples(1.5), false);
  assert.ok(i.buyMarketApples(1));
  assert.equal(p.view("market").status, "active");
  assert.ok(i.buyMarketApples(2));
  assert.equal(p.view("market").status, "completed");
  assert.equal(stock?.fen, 29400);
  assert.equal(
    inspectInventory(stock!).filter(({ line }) => line.item === "postcard")
      .length,
    1,
  );
  assert.ok(i.buyMarketApples(5));
  assert.equal(i.buyMarketApples(1), false);
});

test("the airport writing quest is actually linked to a published exercise and accepts only verified evidence", async () => {
  const { buildRelease, locatePointRelease, releaseInput } = await import(
    "../packages/language/release.ts"
  );
  const published = await buildRelease(releaseInput, "2026-12-08T00:00:00Z");
  const records = locatePointRelease(
    published,
    "zh-Hans-CN",
    "pek-arrivals",
    "mei",
  );
  assert.ok(
    records.some(
      (r) =>
        r.kind === "exercise" &&
        r.id === "airport-baggage-check" &&
        r.status === "PUBLISHED",
    ),
  );
  const bus = createJourneySignals("beijing", "writing");
  let rewards = 0;
  const p = createMarketQuest(
    undefined,
    () => "writing",
    () => {
      rewards++;
      return true;
    },
    () => {},
  );
  bus.subscribe(p.observe);
  bus.visit("pek-arrivals", { x: 8, y: 10 });
  assert.ok(p.accept("pek-arrivals", "write"));
  bus.interact("mei");
  bus.answer("unverified", "airport-baggage-check", "find-baggage");
  bus.answer("correct", "unrelated-exercise", "find-baggage");
  assert.equal(p.view("pek-arrivals").status, "active");
  bus.answer("correct", "airport-baggage-check", "find-baggage");
  assert.equal(p.view("pek-arrivals").status, "completed");
  assert.equal(rewards, 1);
});

test("finding a person requires reaching the destination and speaking to the right NPC", () => {
  const bus = createJourneySignals("beijing", "find-person");
  let rewards = 0;
  const q = createMarketQuest(
    undefined,
    () => "find-person",
    () => {
      rewards++;
      return true;
    },
    () => {},
  );
  bus.subscribe(q.observe);
  bus.visit("market", { x: 7, y: 8 });
  assert.ok(q.accept("market", "find"));
  bus.interact("sun");
  bus.visit("hutong", { x: 7, y: 8 });
  assert.equal(q.view("hutong").status, "active");
  assert.equal(rewards, 0);
  bus.interact("someone-else");
  assert.equal(q.view("hutong").status, "active");
  bus.interact("chen");
  assert.ok(q.view("hutong").postcard);
  assert.equal(rewards, 1);
});

test("a delivery only transfers real stock and finishes after reaching the other world", () => {
  const bus = createJourneySignals("beijing", "delivery");
  let stock: InventoryState | undefined;
  const profile = fresh("market");
  const i = openAdventureInventory(
    profile,
    "beijing",
    undefined,
    (state) => {
      stock = state;
    },
    undefined,
    bus.marketPurchase,
    bus.marketDelivery,
    () => bus.snapshot().world.id ?? profile.world,
  )!;
  const p = createMarketQuest(
    undefined,
    () => "delivery",
    i.claimMarketPostcard,
    () => {},
    undefined,
    () => i.canBuyMarketApples(2),
  );
  bus.subscribe(p.observe);
  bus.visit("market", profile.position);
  assert.ok(p.accept("market", "deliver"));
  bus.interact("sun");
  assert.ok(i.buyMarketApples(2));
  assert.equal(p.canHandoff("hutong", "chen"), false);
  assert.equal(i.deliverHutongApples(), false);
  bus.visit("hutong", { x: 7, y: 8 });
  assert.equal(p.canHandoff("hutong", "wrong"), false);
  assert.ok(p.canHandoff("hutong", "chen"));
  assert.equal(p.view("hutong").postcard, false);
  assert.ok(i.deliverHutongApples());
  assert.equal(i.deliverHutongApples(), false);
  assert.equal(p.view("hutong").status, "completed");
  assert.equal(
    inspectInventory(stock!).filter(({ line }) => line.item === "apple").length,
    0,
  );
  assert.equal(
    inspectInventory(stock!, "npc:hutong:chen")[0].line.item,
    "apple",
  );
});

test("collecting vouchers only accepts the expected source and keeps one copy in inventory", () => {
  const journey = createJourneySignals("beijing", "collect-vouchers");
  const profile = fresh("market");
  let stock: InventoryState | undefined;
  const inventory = openAdventureInventory(
    profile,
    "beijing",
    undefined,
    (value) => {
      stock = value;
    },
  )!;
  const quest = createMarketQuest(
    undefined,
    () => "collect-vouchers",
    inventory.claimMarketPostcard,
    () => {},
  );
  journey.subscribe(quest.observe);
  journey.visit("market", profile.position);
  assert.ok(quest.accept("market", "collect"));
  assert.equal(quest.collectAt("market", "fruit-sample"), undefined);
  journey.interact("sun");
  assert.equal(quest.collectAt("market", "packing-station"), undefined);
  assert.equal(quest.collectAt("hutong", "fruit-sample"), undefined);
  assert.ok(quest.collectAt("market", "fruit-sample"));
  const first = inventory.collectMarketVoucher("fruit-sample")!;
  journey.marketCollect(first);
  assert.ok(quest.collectAt("market", "packing-station"));
  journey.marketCollect(inventory.collectMarketVoucher("fruit-sample")!);
  assert.equal(quest.view("market").status, "active");
  journey.marketCollect(inventory.collectMarketVoucher("packing-station")!);
  assert.equal(quest.view("market").status, "completed");
  const items = inspectInventory(stock!).map(({ line }) => line.item);
  for (const item of [
    "marketSampleVoucher",
    "marketPackingVoucher",
    "postcard",
  ])
    assert.equal(items.filter((id) => id === item).length, 1);
});

test("wrong-order quest needs the exact tray and distinct successful correction", () => {
  const journey = createJourneySignals("beijing", "wrong-order");
  let rewards = 0;
  const quest = createMarketQuest(
    undefined,
    () => "wrong-order",
    () => {
      rewards++;
      return true;
    },
    () => {},
  );
  journey.subscribe(quest.observe);
  journey.visit("restaurant", fresh("restaurant").position);
  assert.ok(quest.accept("restaurant", "correct-order"));
  journey.interact("pickup-tray");
  assert.equal(quest.correctionAt("restaurant", "pickup-tray"), undefined);
  journey.interact("gao");
  journey.interact("menu");
  assert.equal(quest.correctionAt("restaurant", "gao"), undefined);
  journey.interact("pickup-tray");
  assert.equal(quest.correctionAt("restaurant", "gao"), "conversation");
  journey.completeConversation("gao", "restaurant-order-v1");
  assert.equal(rewards, 0);
  journey.completeConversation("gao", "restaurant-correct-order-v1");
  journey.completeConversation("gao", "restaurant-correct-order-v1");
  assert.equal(rewards, 1);
});

test("decoding a clue requires the note, its correct interpretation, and the right meeting point", () => {
  const journey = createJourneySignals("beijing", "decode-clue");
  let rewards = 0;
  const quest = createMarketQuest(
    undefined,
    () => "decode-clue",
    () => {
      rewards++;
      return true;
    },
    () => {},
  );
  journey.subscribe(quest.observe);
  journey.visit("hutong", fresh("hutong").position);
  assert.ok(quest.accept("hutong", "decode"));
  journey.interact("chen");
  journey.interact("house-number");
  assert.equal(quest.decodeAt("hutong", "welcome-card"), false);
  journey.interact("welcome-card");
  assert.equal(quest.decodeAt("hutong", "welcome-card"), true);
  journey.answer("wrong", "hutong-doorbell-message", "read-directions");
  journey.answer("correct", "irrelevant-clue", "read-directions");
  journey.interact("house-number");
  assert.equal(rewards, 0);
  journey.answer("correct", "hutong-doorbell-message", "read-directions");
  journey.interact("garden-pot");
  assert.equal(rewards, 0);
  journey.interact("house-number");
  journey.interact("house-number");
  assert.equal(rewards, 1);
});

test("matching the owner moves only the right bag instance and grants a single reward", () => {
  const journey = createJourneySignals("beijing", "bag-owner");
  const p = fresh("market");
  let stock: InventoryState | undefined;
  const items = openAdventureInventory(p, "beijing", undefined, (value) => {
    stock = value;
  })!;
  const quest = createMarketQuest(
    undefined,
    () => "bag-owner",
    items.claimMarketPostcard,
    () => {},
  );
  journey.subscribe(quest.observe);
  journey.visit("market", p.position);
  assert.ok(quest.accept("market", "return-owner"));
  journey.interact("sun");
  assert.equal(quest.bagAt("market", "sun"), undefined);
  assert.ok(items.prepareMarketBags());
  assert.ok(items.prepareMarketBags());
  journey.interact("packing-station");
  assert.equal(quest.bagAt("market", "sun"), "return");
  assert.equal(
    items.returnMarkedMarketBag("market-bag-blue-ribbon"),
    undefined,
  );
  const receipt = items.returnMarkedMarketBag("market-bag-red-ribbon");
  assert.ok(receipt);
  journey.marketBagHandoff(receipt);
  journey.marketBagHandoff(receipt);
  assert.equal(quest.view("market").status, "completed");
  assert.equal(
    inspectInventory(stock!, "ground:market:packing-station").length,
    1,
  );
  const [owned] = inspectInventory(stock!, "npc:market:sun");
  assert.equal(
    owned.line.kind === "instance" && owned.line.instanceId,
    "market-bag-red-ribbon",
  );
  assert.equal(
    inspectInventory(stock!).filter(({ line }) => line.item === "postcard")
      .length,
    1,
  );
});

test("guiding to a station needs the correct utterance, portal and station agent", () => {
  const journey = createJourneySignals("beijing", "guide-to-station");
  let rewards = 0;
  const quest = createMarketQuest(
    undefined,
    () => "guide-to-station",
    () => {
      rewards++;
      return true;
    },
    () => {},
  );
  journey.subscribe(quest.observe);
  journey.visit("dongcheng", fresh("dongcheng").position);
  assert.ok(quest.accept("dongcheng", "guide"));
  journey.interact("li");
  assert.ok(quest.guideAt("dongcheng", "li"));
  journey.answer("wrong", "guide-dongzhimen-station", "guide-to-station");
  journey.visit("dongzhimen", fresh("dongzhimen").position);
  journey.interact("he");
  assert.equal(rewards, 0);
  journey.visit("dongcheng", fresh("dongcheng").position);
  journey.answer("correct", "guide-dongzhimen-station", "guide-to-station");
  journey.visit("beihai", fresh("beihai").position);
  journey.interact("he");
  assert.equal(rewards, 0);
  journey.visit("dongcheng", fresh("dongcheng").position);
  journey.visit("dongzhimen", fresh("dongzhimen").position);
  assert.equal(rewards, 0);
  journey.interact("he");
  assert.equal(rewards, 1);
});

test("reweighing needs the actual scale, correct unit, and final confirmation", () => {
  const journey = createJourneySignals("beijing", "reweigh");
  let rewards = 0;
  const quest = createMarketQuest(
    undefined,
    () => "reweigh",
    () => {
      rewards++;
      return true;
    },
    () => {},
  );
  journey.subscribe(quest.observe);
  journey.visit("market", fresh("market").position);
  assert.ok(quest.accept("market", "reweigh"));
  journey.interact("sun");
  assert.equal(quest.weightAt("market", "market-scale"), "initial");
  journey.interact("market-scale");
  assert.equal(quest.weightAt("market", "sun"), "correct");
  journey.answer("wrong", "market-correct-apple-weight", "weight-and-quantity");
  journey.interact("market-scale");
  assert.equal(rewards, 0);
  journey.answer(
    "correct",
    "market-correct-apple-weight",
    "weight-and-quantity",
  );
  assert.equal(quest.weightAt("market", "market-scale"), "final");
  journey.interact("fruit-sample");
  assert.equal(rewards, 0);
  journey.interact("market-scale");
  journey.interact("market-scale");
  assert.equal(rewards, 1);
});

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

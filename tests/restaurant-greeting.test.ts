import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  applyRestaurantGreeting,
  createGreetingState,
  restaurantGreetingLines,
  restaurantGreetingNpc,
} from "../apps/web/src/restaurant-greeting.ts";

const near = {
  npcId: restaurantGreetingNpc.id,
  nearby: true,
  handsFree: true,
};

test("a wave precedes an optional, explicitly accepted handshake", () => {
  const start = createGreetingState();
  assert.equal(applyRestaurantGreeting(start, "shake", near), start);
  assert.equal(applyRestaurantGreeting(start, "offer-handshake", near), start);
  const waved = applyRestaurantGreeting(start, "wave", near);
  assert.deepEqual(waved, { phase: "greeted", gesture: "wave" });
  assert.equal(applyRestaurantGreeting(waved, "shake", near), waved);
  const accepted = applyRestaurantGreeting(waved, "offer-handshake", near);
  assert.deepEqual(accepted, { phase: "accepted", gesture: null });
  const shaken = applyRestaurantGreeting(accepted, "shake", near);
  assert.deepEqual(shaken, { phase: "shaken", gesture: "handshake" });
  assert.equal(applyRestaurantGreeting(shaken, "shake", near), shaken);
});

test("a busy participant can politely decline before or after accepting", () => {
  const waved = applyRestaurantGreeting(createGreetingState(), "wave", near);
  const busy = { ...near, handsFree: false };
  const declined = applyRestaurantGreeting(waved, "offer-handshake", busy);
  assert.deepEqual(declined, { phase: "declined", gesture: null });
  assert.equal(applyRestaurantGreeting(declined, "shake", near), declined);
  const accepted = applyRestaurantGreeting(declined, "offer-handshake", near);
  assert.deepEqual(applyRestaurantGreeting(accepted, "shake", busy), declined);
});

test("leaving proximity or addressing another NPC clears acceptance", () => {
  const waved = applyRestaurantGreeting(createGreetingState(), "wave", near);
  const accepted = applyRestaurantGreeting(waved, "offer-handshake", near);
  assert.deepEqual(
    applyRestaurantGreeting(accepted, "shake", { ...near, nearby: false }),
    createGreetingState(),
  );
  assert.deepEqual(
    applyRestaurantGreeting(accepted, "shake", { ...near, npcId: "other" }),
    createGreetingState(),
  );
  assert.deepEqual(
    applyRestaurantGreeting(accepted, "reset", near),
    createGreetingState(),
  );
});

test("each greeting line has Chinese, pronunciation and Vietnamese", () => {
  for (const line of Object.values(restaurantGreetingLines)) {
    assert.match(line.text, /\p{Script=Han}/u);
    assert.ok(line.pinyin.trim());
    assert.ok(line.vietnamese.trim());
  }
});

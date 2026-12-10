import assert from "node:assert/strict";
import test from "node:test";
import { worldById } from "../packages/core/content.ts";
import {
  openLifeWalk,
  persistLifeWalk,
} from "../apps/web/src/life-walk-save.ts";

const look = "?visual-style=cartoon";
const beijing = worldById.get("pek-arrivals")!;
const london = worldById.get("london-tube")!;
function setup() {
  const data = new Map([
    ["lingotrip:profile:v1", "travel-save"],
    ["lingotrip:profile:v1:london", "london-travel-save"],
  ]);
  return {
    data,
    port: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, v: string) => {
        data.set(key, v);
      },
    },
  };
}
test("life walk saves and restores independently for both worlds; does not mutate travel", () => {
  const { data, port } = setup();
  assert.equal(
    persistLifeWalk(
      { world: beijing.id, position: beijing.spawn },
      "china",
      look,
      port,
    ),
    true,
  );
  assert.equal(
    persistLifeWalk(
      { world: london.id, position: london.spawn },
      "uk",
      look,
      port,
    ),
    true,
  );
  assert.equal(openLifeWalk("china", look, port).saved?.world, beijing.id);
  assert.equal(openLifeWalk("uk", look, port).saved?.world, london.id);
  assert.equal(data.get("lingotrip:profile:v1"), "travel-save");
  assert.equal(data.get("lingotrip:profile:v1:london"), "london-travel-save");
});
test("wrong country and unreadable save fail closed", () => {
  const { data, port } = setup();
  assert.equal(
    persistLifeWalk(
      { world: london.id, position: london.spawn },
      "china",
      look,
      port,
    ),
    false,
  );
  data.set("lingotrip:life:walk:v1:china", '{"version":4}');
  assert.equal(openLifeWalk("china", look, port).readOnly, true);
  assert.equal(
    persistLifeWalk(
      { world: beijing.id, position: beijing.spawn },
      "china",
      look,
      port,
    ),
    false,
  );
  assert.equal(data.get("lingotrip:life:walk:v1:china"), '{"version":4}');
});

test("expanded Market position belongs to Life without replacing the travel-only Market coordinate", () => {
  const { data, port } = setup();
  const travelKey = "lingotrip:preview:beijing:market-floor-position:v1";
  data.set(travelKey, '{"version":1,"position":{"x":3,"y":9.75}}');
  const point = { x: 17.3, y: 10 };
  assert.equal(
    persistLifeWalk({ world: "market", position: point }, "china", look, port),
    true,
  );
  assert.deepEqual(openLifeWalk("china", look, port).saved?.position, point);
  assert.equal(
    data.get(travelKey),
    '{"version":1,"position":{"x":3,"y":9.75}}',
  );
});

test("a saved empty string, malformed envelope and locked storage never trigger a write", () => {
  const { data, port } = setup();
  const key = "lingotrip:life:walk:v1:china";
  const next = { world: beijing.id, position: beijing.spawn };
  for (const corrupt of [
    "",
    "not-json",
    "null",
    '{"version":1}',
    '{"version":1,"walk":{"world":"missing","position":{"x":1,"y":1}}}',
  ]) {
    data.set(key, corrupt);
    assert.deepEqual(openLifeWalk("china", look, port), { readOnly: true });
    assert.equal(persistLifeWalk(next, "china", look, port), false);
    assert.equal(data.get(key), corrupt);
  }
  let writes = 0;
  const denied = {
    getItem: () => {
      throw new Error("storage denied");
    },
    setItem: () => {
      writes++;
    },
  };
  assert.deepEqual(openLifeWalk("china", look, denied), { readOnly: true });
  assert.equal(persistLifeWalk(next, "china", look, denied), false);
  assert.equal(writes, 0);
  assert.equal(
    persistLifeWalk(next, "china", look, {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota denied");
      },
    }),
    false,
  );
});

test("wrong-owner and out-of-bounds saves cannot be replaced by new valid positions", () => {
  const { data, port } = setup();
  const key = "lingotrip:life:walk:v1:china";
  for (const invalid of [
    { world: london.id, position: london.spawn },
    { world: beijing.id, position: { x: -1, y: 0 } },
    { world: beijing.id, position: { x: beijing.width, y: 0 } },
    { world: beijing.id, position: { x: "2", y: 1 } },
    { world: beijing.id, position: { x: null, y: 0 } },
  ]) {
    const raw = JSON.stringify({ version: 1, walk: invalid });
    data.set(key, raw);
    assert.deepEqual(openLifeWalk("china", look, port), { readOnly: true });
    assert.equal(
      persistLifeWalk(
        { world: beijing.id, position: beijing.spawn },
        "china",
        look,
        port,
      ),
      false,
    );
    assert.equal(data.get(key), raw);
  }
});

test("student orientation reloads its own location without replacing the regular Beijing walk", () => {
  const { data, port } = setup();
  const courtyard = worldById.get("courtyard")!;
  assert.equal(
    persistLifeWalk(
      { world: beijing.id, position: beijing.spawn },
      "china",
      look,
      port,
    ),
    true,
  );
  const before = data.get("lingotrip:life:walk:v1:china");
  assert.equal(
    persistLifeWalk(
      { world: courtyard.id, position: courtyard.spawn },
      "china",
      look,
      port,
      true,
    ),
    true,
  );
  assert.equal(
    openLifeWalk("china", look, port, true).saved?.world,
    courtyard.id,
  );
  assert.equal(openLifeWalk("china", look, port).saved?.world, beijing.id);
  assert.equal(data.get("lingotrip:life:walk:v1:china"), before);
  assert.equal(data.get("lingotrip:profile:v1"), "travel-save");
});

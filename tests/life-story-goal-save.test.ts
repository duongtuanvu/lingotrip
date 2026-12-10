import assert from "node:assert/strict";
import test from "node:test";
import {
  loadLifeCharacter,
  saveLifeGoalAcrossTabs,
  saveLifeOutfitAcrossTabs,
} from "../apps/web/src/life-character-save.ts";
import type { LifeCharacter } from "../packages/core/life-character.ts";

const key = "lingotrip:life:character:v1:china";
const character: LifeCharacter = {
  name: "Minh An",
  destination: "china",
  role: "office",
  beginning: "settling",
  look: "traveler-male",
  goal: "career",
  hair: "cropped",
  outfit: "casual",
};
function fixture() {
  const records = new Map([
    [key, JSON.stringify({ version: 1, revision: 4, character })],
    ["lingotrip:life:clock:v1:china", "clock bytes"],
    ["lingotrip:life:wallet:v1:china", "wallet bytes"],
    ["lingotrip:life:walk:v1:china", "walk bytes"],
    ["lingotrip:life:character:v1:uk", "London bytes"],
  ]);
  const writes: string[] = [];
  const requests: string[] = [];
  const queues = new Map<string, Promise<unknown>>();
  const storage = {
    getItem: (key: string) => records.get(key) ?? null,
    setItem(key: string, raw: string) {
      writes.push(key);
      records.set(key, raw);
    },
  };
  const locks = {
    request<T>(name: string, callback: (lock: Lock) => T) {
      requests.push(name);
      const pending = (queues.get(name) ?? Promise.resolve()).then(() =>
        callback({ name, mode: "exclusive" }),
      );
      queues.set(
        name,
        pending.catch(() => undefined),
      );
      return pending;
    },
  } as Pick<LockManager, "request">;
  return { records, writes, requests, storage, locks };
}

test("only a changed goal on the same revision updates the character; the same goal is a no-op", async () => {
  const { storage, locks, writes, requests, records } = fixture();
  const before = [...records];
  const noOp = await saveLifeGoalAcrossTabs(
    "china",
    "career",
    4,
    storage,
    locks,
    () => true,
  );
  assert.equal(noOp.state, "saved");
  assert.deepEqual([...records], before);
  const saved = await saveLifeGoalAcrossTabs(
    "china",
    "friends",
    4,
    storage,
    locks,
    () => true,
  );
  assert.deepEqual(saved, {
    state: "saved",
    value: {
      version: 1,
      revision: 5,
      character: { ...character, goal: "friends" },
    },
  });
  assert.deepEqual(writes, [key]);
  assert.deepEqual(requests, [key, key]);
  for (const [other, raw] of before)
    if (other !== key) assert.equal(records.get(other), raw);
});

test("concurrent changes serialize; only first revision wins", async () => {
  const { storage, locks, writes } = fixture();
  const [first, stale] = await Promise.all([
    saveLifeGoalAcrossTabs("china", "friends", 4, storage, locks, () => true),
    saveLifeGoalAcrossTabs(
      "china",
      "independence",
      4,
      storage,
      locks,
      () => true,
    ),
  ]);
  assert.equal(first.state, "saved");
  assert.deepEqual(stale, { state: "changed" });
  assert.deepEqual(writes, [key]);
});

test("a competing wardrobe save and a closed guard cannot lose newer appearance or change goal", async () => {
  const { storage, locks, writes } = fixture();
  const wardrobe = saveLifeOutfitAcrossTabs(
    "china",
    "office",
    4,
    storage,
    locks,
    () => true,
  );
  const stale = saveLifeGoalAcrossTabs(
    "china",
    "friends",
    4,
    storage,
    locks,
    () => true,
  );
  assert.equal((await wardrobe).state, "saved");
  assert.deepEqual(await stale, { state: "changed" });
  let open = true;
  const closed = saveLifeGoalAcrossTabs(
    "china",
    "friends",
    5,
    storage,
    locks,
    () => open,
  );
  open = false;
  assert.deepEqual(await closed, { state: "changed" });
  assert.deepEqual(loadLifeCharacter("china", storage), {
    state: "saved",
    value: {
      version: 1,
      revision: 5,
      character: { ...character, outfit: "office" },
    },
  });
  assert.deepEqual(writes, [key]);
});

test("missing, blocked and invalid saves fail closed without creating a character", async () => {
  const { storage, locks, writes, records } = fixture();
  for (const goal of ["constructor", "toString", 4, null]) {
    assert.deepEqual(
      await saveLifeGoalAcrossTabs(
        "china",
        goal,
        4,
        storage,
        locks,
        () => true,
      ),
      { state: "invalid" },
    );
  }
  assert.deepEqual(
    await saveLifeGoalAcrossTabs(
      "uk",
      "friends",
      4,
      storage,
      locks,
      () => true,
    ),
    { state: "invalid" },
  );
  assert.deepEqual(
    await saveLifeGoalAcrossTabs(
      "china",
      "friends",
      4,
      storage,
      undefined,
      () => true,
    ),
    { state: "unavailable" },
  );
  records.delete(key);
  assert.deepEqual(
    await saveLifeGoalAcrossTabs(
      "china",
      "friends",
      4,
      storage,
      locks,
      () => true,
    ),
    { state: "empty" },
  );
  records.set(key, "{");
  assert.deepEqual(
    await saveLifeGoalAcrossTabs(
      "china",
      "friends",
      4,
      storage,
      locks,
      () => true,
    ),
    { state: "invalid" },
  );
  assert.deepEqual(writes, []);
});

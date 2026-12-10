import assert from "node:assert/strict";
import test from "node:test";
import {
  loadLifeCharacter,
  saveLifeCharacterAcrossTabs,
} from "../apps/web/src/life-character-save.ts";
import {
  openLifeWalk,
  persistLifeWalk,
} from "../apps/web/src/life-walk-save.ts";
import { worldById } from "../packages/core/content.ts";
import {
  readLifeCharacter,
  type LifeCharacter,
} from "../packages/core/life-character.ts";
import { lifeWardrobeChoices } from "../packages/core/life-wardrobe.ts";

const charKey = "lingotrip:life:character:v1:china";
const ukCharKey = "lingotrip:life:character:v1:uk";
const original = {
  name: "Minh An",
  look: "traveler-male",
  destination: "china",
  role: "logistics",
  beginning: "settling",
  goal: "career",
} as const satisfies LifeCharacter;
const originalBytes = JSON.stringify({
  version: 1,
  revision: 17,
  character: original,
});
const londonBytes = JSON.stringify({
  version: 1,
  revision: 3,
  character: { ...original, destination: "uk" },
});
const wardrobe = { ...original, hair: "cropped", outfit: "office" } as const;

function fixture() {
  const data = new Map([
    [charKey, originalBytes],
    [ukCharKey, londonBytes],
    ["lingotrip:profile:v1", "beijing profile bytes"],
    ["lingotrip:profile:v1:london", "london profile bytes"],
    [
      "lingotrip:preview:beijing:market-floor-position:v1",
      "market coordinates",
    ],
  ]);
  const locked: string[] = [];
  const pending = new Map<string, Promise<unknown>>();
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
  const locks = {
    request(name: string, run: () => unknown) {
      locked.push(name);
      const job = (pending.get(name) ?? Promise.resolve()).then(run);
      pending.set(
        name,
        job.catch(() => undefined),
      );
      return job;
    },
  } as Pick<LockManager, "request">;
  return { data, storage, locks, locked };
}

test("F01 v1 profile receives display defaults without rewriting the profile", () => {
  const { data, storage } = fixture();
  const snapshot = [...data];
  const loaded = loadLifeCharacter("china", storage);
  assert.deepEqual(loaded, {
    state: "saved",
    value: { version: 1, revision: 17, character: original },
  });
  assert.deepEqual(lifeWardrobeChoices(original.look), {
    hair: "swept",
    outfit: "casual",
  });
  assert.deepEqual(openLifeWalk("china", "?visual-style=cartoon", storage), {
    readOnly: false,
  });
  assert.deepEqual([...data], snapshot);
});

test("F02 writes under the existing per-country lock and keeps other experience bytes untouched", async () => {
  const { data, storage, locks, locked } = fixture();
  const [first, stale] = await Promise.all([
    saveLifeCharacterAcrossTabs(wardrobe, 17, storage, locks),
    saveLifeCharacterAcrossTabs(
      { ...wardrobe, outfit: "casual" },
      17,
      storage,
      locks,
    ),
  ]);
  assert.equal(first.state, "saved");
  assert.equal(stale.state, "changed");
  assert.deepEqual(locked, [charKey, charKey]);
  assert.deepEqual(loadLifeCharacter("china", storage), {
    state: "saved",
    value: { version: 1, revision: 18, character: wardrobe },
  });
  const london = worldById.get("london-cafe")!;
  assert.equal(
    persistLifeWalk(
      { world: london.id, position: london.spawn },
      "uk",
      "",
      storage,
    ),
    true,
  );
  assert.equal(loadLifeCharacter("uk", storage).state, "saved");
  assert.equal(data.get(ukCharKey), londonBytes);
  assert.equal(data.get("lingotrip:profile:v1"), "beijing profile bytes");
  assert.equal(data.get("lingotrip:profile:v1:london"), "london profile bytes");
  assert.equal(
    data.get("lingotrip:preview:beijing:market-floor-position:v1"),
    "market coordinates",
  );
});

test("strict wardrobe parser rejects foreign, unlisted and non-string variants", () => {
  for (const hair of ["tied", "__proto__", null, 1])
    assert.equal(readLifeCharacter({ ...wardrobe, hair }), undefined);
  for (const outfit of ["unknown", "constructor", false, null])
    assert.equal(readLifeCharacter({ ...wardrobe, outfit }), undefined);
  assert.deepEqual(readLifeCharacter(wardrobe), wardrobe);
});

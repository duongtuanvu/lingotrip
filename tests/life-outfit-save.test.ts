import assert from "node:assert/strict";
import test from "node:test";
import {
  loadLifeCharacter,
  saveLifeCharacter,
  saveLifeOutfitAcrossTabs,
} from "../apps/web/src/life-character-save.ts";
import type { LifeCharacter } from "../packages/core/life-character.ts";

const character = {
  name: "An",
  look: "traveler-male",
  destination: "china",
  role: "office",
  beginning: "settling",
  goal: "career",
  hair: "cropped",
} as const satisfies LifeCharacter;
const characterKey = "lingotrip:life:character:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";

function fake() {
  const store = new Map([
    [walletKey, "preserve-wallet"],
    [walkKey, "preserve-position"],
  ]);
  const writes: string[] = [];
  const lockKeys: string[] = [];
  const io = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      writes.push(key);
      store.set(key, value);
    },
  };
  let pending: Promise<unknown> = Promise.resolve();
  const locks = {
    request(key: string, run: () => unknown) {
      lockKeys.push(key);
      const next = pending.then(run);
      pending = next.catch(() => undefined);
      return next;
    },
  } as Pick<LockManager, "request">;
  return { store, writes, lockKeys, io, locks };
}

test("outfit selection changes no other field or Life storage and an old default remains a no-op", async () => {
  const f = fake();
  assert.equal(saveLifeCharacter(character, 0, f.io).state, "saved");
  const before = loadLifeCharacter("china", f.io);
  assert.deepEqual(
    await saveLifeOutfitAcrossTabs(
      "china",
      "casual",
      1,
      f.io,
      f.locks,
      () => true,
    ),
    before,
  );
  assert.deepEqual(f.writes, [characterKey]);
  const saved = await saveLifeOutfitAcrossTabs(
    "china",
    "office",
    1,
    f.io,
    f.locks,
    () => true,
  );
  assert.deepEqual(saved, {
    state: "saved",
    value: {
      version: 1,
      revision: 2,
      character: { ...character, outfit: "office" },
    },
  });
  assert.deepEqual(f.lockKeys, [characterKey, characterKey]);
  assert.deepEqual(f.writes, [characterKey, characterKey]);
  assert.equal(f.store.get(walletKey), "preserve-wallet");
  assert.equal(f.store.get(walkKey), "preserve-position");
});

test("stale, tampered, missing, and closed wardrobe requests cannot change an existing character", async () => {
  const f = fake();
  assert.equal(
    (
      await saveLifeOutfitAcrossTabs(
        "china",
        "office",
        1,
        f.io,
        f.locks,
        () => true,
      )
    ).state,
    "empty",
  );
  assert.equal(saveLifeCharacter(character, 0, f.io).state, "saved");
  for (const invalid of ["__proto__", {}, undefined])
    assert.deepEqual(
      await saveLifeOutfitAcrossTabs(
        "china",
        invalid,
        1,
        f.io,
        f.locks,
        () => true,
      ),
      { state: "invalid" },
    );
  assert.deepEqual(
    await saveLifeOutfitAcrossTabs(
      "china",
      "office",
      1,
      f.io,
      undefined,
      () => true,
    ),
    { state: "unavailable" },
  );
  let open = true;
  const queued = saveLifeOutfitAcrossTabs(
    "china",
    "office",
    1,
    f.io,
    f.locks,
    () => open,
  );
  open = false;
  assert.deepEqual(await queued, { state: "changed" });
  const accepted = saveLifeOutfitAcrossTabs(
    "china",
    "office",
    1,
    f.io,
    f.locks,
    () => true,
  );
  const stale = saveLifeOutfitAcrossTabs(
    "china",
    "casual",
    1,
    f.io,
    f.locks,
    () => true,
  );
  assert.equal((await accepted).state, "saved");
  assert.deepEqual(await stale, { state: "changed" });
  assert.deepEqual(f.writes, [characterKey, characterKey]);
});

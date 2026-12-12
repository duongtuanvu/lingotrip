import assert from "node:assert/strict";
import test from "node:test";
import {
  exportLife,
  importLife,
  archiveUnreadableProfile,
} from "../apps/web/src/life-backup.ts";
import {
  saveLifeCharacter,
  lifeCharacterStorageKey,
} from "../apps/web/src/life-character-save.ts";
import { emptyLifeWallet } from "../apps/web/src/life-wallet-storage.ts";
import { roleObjective } from "../apps/web/src/life-role-objective.ts";
import type { LifeCharacter } from "../packages/core/life-character.ts";
const character: LifeCharacter = {
  name: "An",
  destination: "china",
  role: "logistics",
  goal: "independence",
  beginning: "settling",
  look: "traveler-male",
};
const key = lifeCharacterStorageKey("china");
const locks = {
  request: async (_key: string, run: () => unknown) => run(),
} as unknown as LockManager;
const wallet = "lingotrip:life:wallet:v1:china";
function fixture() {
  const rows = new Map<string, string>();
  return {
    rows,
    getItem: (k: string) => rows.get(k) ?? null,
    setItem: (k: string, v: string) => void rows.set(k, v),
    removeItem: (k: string) => void rows.delete(k),
  };
}
function backup() {
  const source = fixture();
  saveLifeCharacter(character, 0, source);
  source.setItem(
    wallet,
    JSON.stringify({
      version: 1,
      destination: "china",
      inventory: emptyLifeWallet(),
    }),
  );
  source.setItem(
    "lingotrip:life:walk:v1:china",
    JSON.stringify({
      version: 1,
      walk: { world: "market", position: { x: 10.15, y: 3.7 } },
    }),
  );
  source.setItem("lingotrip:profile:v1", "travel-private");
  source.setItem("lingotrip:life:character:v1:uk", "uk-private");
  return exportLife("china", source);
}

test("Life transfer preserves the wallet and position, without mixing destinations or overwriting progress", async () => {
  const text = backup(),
    store = fixture();
  assert(!text.includes("private"));
  assert.equal(await importLife(text, "china", store, locks), "restored");
  assert.equal(exportLife("china", store), text);
  store.setItem(wallet, "new activity");
  assert.equal(await importLife(text, "china", store, locks), "occupied");
  assert.equal(store.getItem(wallet), "new activity");
});
test("wrong country, foreign keys, invalid inventory or quota failure leave the target empty", async () => {
  const text = backup(),
    store = fixture();
  await assert.rejects(importLife(text, "uk", store, locks));
  for (const bad of [{ other: "{}" }, { [wallet]: "{}" }, { [key]: "{" }]) {
    const doc = JSON.parse(text);
    Object.assign(doc.records, bad);
    await assert.rejects(
      importLife(JSON.stringify(doc), "china", store, locks),
    );
  }
  assert.equal(store.rows.size, 0);
  await assert.rejects(
    importLife(
      text,
      "china",
      {
        ...store,
        setItem: (k, v) => {
          if (k === key) throw Error("quota");
          store.setItem(k, v);
        },
      },
      locks,
    ),
  );
  assert.equal(store.rows.size, 0);
});
test("recovery saves the original bytes and rejects new versions or stale reads", async () => {
  const store = fixture();
  store.setItem(key, '{"version":2}');
  assert(
    !(await archiveUnreadableProfile(
      "china",
      store.getItem(key)!,
      store,
      locks,
    )),
  );
  store.setItem(key, "broken");
  assert(!(await archiveUnreadableProfile("china", "old", store, locks)));
  assert(await archiveUnreadableProfile("china", "broken", store, locks));
  assert.deepEqual([...store.rows.values()], ["broken"]);
  assert.equal(saveLifeCharacter(character, 0, store).state, "saved");
});
test("career hints follow saved work, respect orientation and never write progress", () => {
  const store = fixture();
  const office = { ...character, role: "office" } as const;
  assert.match(
    roleObjective(office, "beijing-life-office", store, false)!.hint,
    /Lý Mai/,
  );
  assert(
    !roleObjective(
      { ...character, role: "student" },
      "courtyard",
      store,
      false,
    ),
  );
  for (const [role, world] of [
    ["student", "courtyard"],
    ["retail", "convenience"],
    ["restaurant", "restaurant"],
    ["factory", "factory-quality-lab"],
  ] as const) {
    assert(roleObjective({ ...character, role }, world, store, true));
    assert(
      !roleObjective(
        { ...character, role, destination: "uk" },
        world,
        store,
        true,
      ),
    );
  }
  assert.equal(store.rows.size, 0);
  store.setItem(
    "lingotrip:life:career:v1:china:office-meeting",
    JSON.stringify({ version: 1, stage: "booked" }),
  );
  assert.match(
    roleObjective(office, "beijing-life-office", store, false)!.hint,
    /số phòng/,
  );
});

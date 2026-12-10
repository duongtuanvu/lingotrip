import assert from "node:assert/strict";
import test from "node:test";
import type { LifeCharacter } from "../packages/core/life-character.ts";
import {
  inspectLifeCareerSwitch,
  saveLifeCareerSwitch,
  type LifeCareerSwitchScope,
} from "../apps/web/src/life-career-switch.ts";
import { lifeCharacterStorageKey } from "../apps/web/src/life-character-save.ts";
import {
  legacyLogisticsKey,
  logisticsKey,
} from "../apps/web/src/life-logistics-storage.ts";

const characterKey = lifeCharacterStorageKey("china");
const clockKey = "lingotrip:life:clock:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const walkKey = "lingotrip:life:walk:v1:china";
const chinaOffice = {
  destination: "china",
  fromRole: "office",
  storyPreview: true,
  world: "dongcheng",
} as const satisfies LifeCareerSwitchScope;
const chinaLogistics = { ...chinaOffice, fromRole: "logistics" } as const;
const profile = {
  name: "An Nhiên",
  look: "traveler-female",
  destination: "china",
  role: "office",
  beginning: "settling",
  goal: "friends",
} as const satisfies LifeCharacter;

function makeStorage(fromRole: "office" | "logistics" = "office") {
  const original = {
    version: 1,
    revision: 5,
    character: { ...profile, role: fromRole },
  };
  const entries = new Map<string, string>([
    [characterKey, JSON.stringify(original)],
    [
      clockKey,
      JSON.stringify({
        version: 1,
        destination: "china",
        clock: { version: 1, elapsedMinutes: 540 },
      }),
    ],
    [
      walkKey,
      JSON.stringify({
        version: 1,
        walk: { world: "dongcheng", position: { x: 8.05, y: 4.2 } },
      }),
    ],
    [
      "lingotrip:life:career:v1:china:office-meeting",
      '{"version":1,"stage":"completed"}',
    ],
    [lifeCharacterStorageKey("uk"), '{"unrelated":true}'],
    ["lingotrip:travel:progress", "untouched"],
  ]);
  const writes: string[] = [];
  const storage = {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => {
      writes.push(key);
      entries.set(key, value);
    },
  };
  return { original, entries, storage, writes };
}

function mockLocks(before?: (key: string) => void) {
  const order: string[] = [];
  const active: string[] = [];
  const locks = {
    async request(key: string, work: () => unknown) {
      order.push(key);
      active.push(key);
      try {
        before?.(key);
        return await work();
      } finally {
        active.pop();
      }
    },
  } as Pick<LockManager, "request">;
  return { locks, order, active };
}

test("ready only for the exact route and persisted role, with no read-side writes", () => {
  const { original, storage, writes } = makeStorage();
  assert.deepEqual(inspectLifeCareerSwitch(chinaOffice, storage), {
    state: "ready",
    record: original,
    target: "logistics",
  });
  for (const scope of [
    { ...chinaOffice, destination: "uk" },
    { ...chinaOffice, storyPreview: false },
    { ...chinaOffice, world: "beijing-life-office" },
    { ...chinaOffice, fromRole: "student" },
  ] as const)
    assert.deepEqual(inspectLifeCareerSwitch(scope, storage), {
      state: "locked",
    });
  assert.deepEqual(inspectLifeCareerSwitch(chinaLogistics, storage), {
    state: "changed",
  });
  assert.deepEqual(writes, []);
});

test("confirmed changes in both directions affect only the exact role and revision", async () => {
  const { original, entries, storage, writes } = makeStorage();
  const before = new Map(entries);
  const { locks, active, order } = mockLocks();
  const ready = () => {
    assert.deepEqual(active, [characterKey, clockKey, legacyLogisticsKey]);
    return true;
  };
  const moved = await saveLifeCareerSwitch(
    chinaOffice,
    5,
    "logistics",
    storage,
    locks,
    ready,
  );
  assert.deepEqual(moved, {
    state: "saved",
    value: {
      ...original,
      revision: 6,
      character: { ...original.character, role: "logistics" },
    },
  });
  assert.deepEqual(
    await saveLifeCareerSwitch(
      chinaOffice,
      5,
      "logistics",
      storage,
      locks,
      ready,
    ),
    { state: "changed" },
  );
  assert.deepEqual(
    await saveLifeCareerSwitch(
      chinaLogistics,
      6,
      "office",
      storage,
      locks,
      ready,
    ),
    {
      state: "saved",
      value: { ...original, revision: 7 },
    },
  );
  assert.equal(order.length, 9);
  assert.deepEqual(writes, [characterKey, characterKey]);
  for (const [key, value] of before)
    if (key !== characterKey) assert.equal(entries.get(key), value);
  assert.equal(entries.size, before.size);
});

test("rejects unpaid shifts and active parcels, then accepts the same receipt after payment", async () => {
  const { entries, storage, writes } = makeStorage("logistics");
  const { locks } = mockLocks();
  const shift = {
    version: 2,
    day: 1,
    product: "salt",
    paidShift: true,
    earnedDays: [],
  };
  entries.set(logisticsKey, JSON.stringify({ ...shift, phase: "labeled" }));
  assert.deepEqual(inspectLifeCareerSwitch(chinaLogistics, storage), {
    state: "unfinished-shift",
  });
  assert.deepEqual(
    await saveLifeCareerSwitch(
      chinaLogistics,
      5,
      "office",
      storage,
      locks,
      () => true,
    ),
    { state: "unfinished-shift" },
  );
  entries.set(
    logisticsKey,
    JSON.stringify({ ...shift, phase: "handed-off", earnedDays: [1] }),
  );
  assert.deepEqual(inspectLifeCareerSwitch(chinaLogistics, storage), {
    state: "unpaid",
  });
  assert.deepEqual(
    await saveLifeCareerSwitch(
      chinaLogistics,
      5,
      "office",
      storage,
      locks,
      () => true,
    ),
    { state: "unpaid" },
  );
  const id = "life-wage-logistics-day-1";
  const receipt = JSON.stringify({
    version: 1,
    destination: "china",
    inventory: {
      version: 1,
      journey: "beijing",
      fen: 600,
      openingFen: 0,
      wallet: [{ id, deltaFen: 600, afterFen: 600 }],
      lines: [],
      applied: [id],
    },
  });
  entries.set(walletKey, receipt);
  assert.equal(
    (
      await saveLifeCareerSwitch(
        chinaLogistics,
        5,
        "office",
        storage,
        locks,
        () => true,
      )
    ).state,
    "saved",
  );
  assert.equal(entries.get(walletKey), receipt);
  assert.deepEqual(writes, [characterKey]);
});

test("queued changes re-read revision and block a scene that moved before the write", async () => {
  const { original, entries, storage, writes } = makeStorage();
  const { locks } = mockLocks((key) => {
    if (key === legacyLogisticsKey)
      entries.set(
        characterKey,
        JSON.stringify({
          ...original,
          revision: 6,
          character: { ...original.character, goal: "career" },
        }),
      );
  });
  assert.deepEqual(
    await saveLifeCareerSwitch(
      chinaOffice,
      5,
      "logistics",
      storage,
      locks,
      () => true,
    ),
    { state: "changed" },
  );
  const current = entries.get(characterKey);
  assert.deepEqual(
    await saveLifeCareerSwitch(
      chinaOffice,
      6,
      "logistics",
      storage,
      mockLocks().locks,
      () => false,
    ),
    { state: "changed" },
  );
  assert.equal(entries.get(characterKey), current);
  assert.deepEqual(writes, []);
});

test("invalid revisions/targets, unavailable locks and corrupt storage fail closed", async () => {
  const { storage, entries, writes } = makeStorage();
  const { locks, order } = mockLocks();
  for (const [revision, target] of [
    [0, "logistics"],
    [2.1, "logistics"],
    [5, "office"],
    [5, "student"],
  ] as const)
    assert.deepEqual(
      await saveLifeCareerSwitch(
        chinaOffice,
        revision,
        target,
        storage,
        locks,
        () => true,
      ),
      { state: "invalid" },
    );
  assert.deepEqual(
    await saveLifeCareerSwitch(
      chinaOffice,
      5,
      "logistics",
      storage,
      undefined,
      () => true,
    ),
    { state: "unavailable" },
  );
  assert.deepEqual(order, []);
  entries.set(characterKey, "{");
  assert.deepEqual(inspectLifeCareerSwitch(chinaOffice, storage), {
    state: "invalid",
  });
  assert.deepEqual(
    await saveLifeCareerSwitch(
      chinaOffice,
      5,
      "logistics",
      storage,
      locks,
      () => true,
    ),
    { state: "invalid" },
  );
  assert.equal(entries.get(characterKey), "{");
  assert.deepEqual(writes, []);
});

test("a racing confirmation cannot win twice under the shared profile lock", async () => {
  const { storage, writes } = makeStorage();
  const pending = new Map<string, Promise<unknown>>();
  const locks = {
    request(key: string, work: () => unknown) {
      const result = (pending.get(key) ?? Promise.resolve()).then(work);
      pending.set(
        key,
        result.catch(() => undefined),
      );
      return result;
    },
  } as Pick<LockManager, "request">;
  const submit = () =>
    saveLifeCareerSwitch(
      chinaOffice,
      5,
      "logistics",
      storage,
      locks,
      () => true,
    );
  const result = await Promise.all([submit(), submit()]);
  assert.deepEqual(
    result.map(({ state }) => state),
    ["saved", "changed"],
  );
  assert.deepEqual(writes, [characterKey]);
});

test("storage failure cannot silently create a new profile or advance a record", async () => {
  const { storage, entries, writes } = makeStorage();
  const { locks } = mockLocks();
  const before = [...entries];
  assert.deepEqual(
    await saveLifeCareerSwitch(
      chinaOffice,
      5,
      "logistics",
      {
        ...storage,
        setItem() {
          throw new Error("Storage full");
        },
      },
      locks,
      () => true,
    ),
    { state: "unavailable" },
  );
  assert.deepEqual([...entries], before);
  assert.deepEqual(writes, []);
  entries.delete(characterKey);
  assert.deepEqual(
    await saveLifeCareerSwitch(
      chinaOffice,
      5,
      "logistics",
      storage,
      locks,
      () => true,
    ),
    { state: "locked" },
  );
  assert.equal(entries.has(characterKey), false);
});

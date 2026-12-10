import assert from "node:assert/strict";
import test from "node:test";
import {
  lifeCharacterStorageKey,
  loadLifeCharacter,
} from "../apps/web/src/life-character-save.ts";
import {
  officeShiftStorageKey,
  writeOfficeShift,
} from "../apps/web/src/life-office-shift-storage.ts";
import {
  officeConflictKey,
  writeOfficeConflict,
} from "../apps/web/src/life-office-conflict-storage.ts";
import {
  commitOfficeStoryReview,
  officeStoryReviewKey,
} from "../apps/web/src/life-office-story-review-storage.ts";
import { officeShiftTargets } from "../packages/core/life-office-shift.ts";

const profileKey = lifeCharacterStorageKey("china");
const office = {
  mode: "life",
  destination: "china",
  role: "office",
  world: officeShiftTargets.world,
} as const;
function fixture() {
  const rows = new Map<string, string>();
  const writes: string[] = [];
  const order: string[] = [];
  const queue = new Map<string, Promise<unknown>>();
  const storage = {
    getItem: (key: string) => rows.get(key) ?? null,
    setItem(key: string, value: string) {
      writes.push(key);
      rows.set(key, value);
    },
  };
  const locks = {
    request<T>(name: string, run: (lock: Lock) => T) {
      order.push(name);
      const res = (queue.get(name) ?? Promise.resolve()).then(() =>
        run({ name, mode: "exclusive" }),
      );
      queue.set(
        name,
        res.catch(() => undefined),
      );
      return res;
    },
  } as Pick<LockManager, "request">;
  const latestRole = (role: "office" | "logistics", revision: number) =>
    rows.set(
      profileKey,
      JSON.stringify({
        version: 1,
        revision,
        character: {
          name: "Minh An",
          role,
          goal: "career",
          beginning: "settling",
          destination: "china",
          look: "traveler-male",
        },
      }),
    );
  const guard = () => {
    const profile = loadLifeCharacter("china", storage);
    return (
      profile.state === "saved" && profile.value.character.role === "office"
    );
  };
  latestRole("office", 1);
  return { rows, writes, order, storage, locks, latestRole, guard };
}

test("H14 rejects a callback holding an old office role after the profile lock changes", async () => {
  const { locks, storage, latestRole, guard, order, writes } = fixture();
  const change = locks.request(profileKey, () => {
    latestRole("logistics", 2);
  });
  const stale = writeOfficeShift(
    office,
    "available",
    { at: officeShiftTargets.coworker, type: "receive" },
    storage,
    locks,
    guard,
  );
  await change;
  assert.deepEqual(await stale, { state: "changed" });
  assert.deepEqual(order, [profileKey, profileKey, officeShiftStorageKey]);
  assert.deepEqual(writes, []);
});

test("H20 checks the active role through its entire lock chain", async () => {
  const { rows, locks, storage, latestRole, guard, order, writes } = fixture();
  rows.set(
    officeShiftStorageKey,
    JSON.stringify({ version: 1, stage: "completed" }),
  );
  const change = locks.request(profileKey, () => {
    latestRole("logistics", 2);
  });
  const stale = writeOfficeConflict(
    office,
    { stage: "available" },
    { at: officeShiftTargets.coworker, type: "receive" },
    storage,
    locks,
    guard,
  );
  await change;
  assert.deepEqual(await stale, { state: "changed" });
  assert.deepEqual(order, [
    profileKey,
    profileKey,
    officeShiftStorageKey,
    officeConflictKey,
  ]);
  assert.deepEqual(writes, []);
});

test("office story cannot commit on stale role even when fixture presence is true", async () => {
  const { rows, locks, storage, latestRole, guard, order, writes } = fixture();
  rows.set(
    officeShiftStorageKey,
    JSON.stringify({ version: 1, stage: "completed" }),
  );
  rows.set(
    officeConflictKey,
    JSON.stringify({
      version: 1,
      progress: { stage: "completed", branch: "change-room" },
    }),
  );
  const change = locks.request(profileKey, () => {
    latestRole("logistics", 2);
  });
  const stale = commitOfficeStoryReview(
    { ...office, storyPreview: true },
    { branch: "change-room", record: null },
    { at: officeShiftTargets.coworker, type: "choose", route: "solo" },
    () => true,
    storage,
    locks,
    guard,
  );
  await change;
  assert.deepEqual(await stale, { state: "changed" });
  assert.deepEqual(order, [
    profileKey,
    profileKey,
    officeShiftStorageKey,
    officeConflictKey,
    officeStoryReviewKey,
  ]);
  assert.deepEqual(writes, []);
});

import assert from "node:assert/strict";
import test from "node:test";
import { lifeOffice } from "../packages/core/life-office-world.ts";
import { lifeOfficeFriendshipFixture } from "../apps/web/src/life-office-friendship-copy.ts";
import {
  lifeOfficeFriendshipKey,
  readLifeOfficeFriendship,
  writeLifeOfficeFriendship,
  type LifeOfficeFriendshipAction,
  type LifeOfficeFriendshipPresence,
  type LifeOfficeFriendshipScope,
} from "../apps/web/src/life-office-friendship.ts";
import {
  officeShiftStorageKey,
  writeOfficeShift,
} from "../apps/web/src/life-office-shift-storage.ts";

const scope = {
  mode: "life",
  destination: "china",
  world: lifeOffice.world,
  role: "office",
  preview: true,
} as const;
const profileKey = "lingotrip:life:character:v1:china";
const clockKey = "lingotrip:life:clock:v1:china";
const walletKey = "lingotrip:life:wallet:v1:china";
const travelKey = "fixture:travel";
const epoch = 4;
const face = {
  ...scope,
  active: true,
  layered: true,
  navigating: false,
  sceneEpoch: epoch,
  player: { x: 3.29, y: 3.68 },
  approach: { x: 3.29, y: 3.68 },
  target: {
    id: lifeOffice.coworker,
    x: 2.44,
    y: 3.62,
    visible: true,
    settled: true,
  },
} as const;
const cabinet = {
  ...face,
  player: lifeOfficeFriendshipFixture.approach,
  approach: lifeOfficeFriendshipFixture.approach,
  target: {
    id: lifeOfficeFriendshipFixture.id,
    ...lifeOfficeFriendshipFixture.at,
    visible: true,
    settled: true,
  },
} as const;
function locks(trace: string[] = []) {
  const held = new Map<string, Promise<unknown>>();
  return {
    request<T>(key: string, callback: () => T | Promise<T>) {
      trace.push(key);
      const prior = held.get(key);
      const next = Promise.resolve(prior)
        .catch(() => undefined)
        .then(callback);
      held.set(key, next);
      return next;
    },
  } as Pick<LockManager, "request">;
}
function fixture() {
  const profile = {
    version: 1,
    revision: 1,
    character: {
      destination: "china",
      role: "office",
      goal: "friends",
      beginning: "settling",
      look: "traveler-male",
      name: "Lữ khách An",
    },
  };
  const writes: string[] = [];
  const data = new Map<string, string>([
    [profileKey, JSON.stringify(profile)],
    [clockKey, "unchanged clock"],
    [walletKey, "unchanged wallet"],
    [travelKey, "unchanged travel"],
  ]);
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      writes.push(key);
      data.set(key, value);
    },
  };
  async function completeShift() {
    const guard = locks();
    assert.equal(
      (
        await writeOfficeShift(
          scope,
          "available",
          { type: "receive", at: lifeOffice.coworker },
          storage,
          guard,
        )
      ).state,
      "saved",
    );
    assert.equal(
      (
        await writeOfficeShift(
          scope,
          "requested",
          { type: "read-board", at: lifeOffice.meetingBoard },
          storage,
          guard,
        )
      ).state,
      "saved",
    );
    assert.equal(
      (
        await writeOfficeShift(
          scope,
          "board-read",
          {
            type: "book",
            at: lifeOffice.meetingBoard,
            room: "302",
            time: "16:00",
          },
          storage,
          guard,
        )
      ).state,
      "saved",
    );
    assert.equal(
      (
        await writeOfficeShift(
          scope,
          "booked",
          { type: "report", at: lifeOffice.coworker, choice: "confirmed" },
          storage,
          guard,
        )
      ).state,
      "saved",
    );
    writes.length = 0;
  }
  function current() {
    const next = readLifeOfficeFriendship(scope, storage);
    if (next.state === "unavailable") throw Error("Expected availability");
    return next;
  }
  return { data, storage, writes, profile, completeShift, current };
}
test("requires a saved office role, completed H14, and exact preview scope", async () => {
  const { data, storage, writes, profile, completeShift, current } = fixture();
  assert.deepEqual(readLifeOfficeFriendship(scope, storage), {
    state: "unavailable",
  });
  await completeShift();
  assert.equal(current().state, "offered");
  for (const wrong of [
    { mode: "travel" },
    { world: lifeOffice.street },
    { role: "factory" },
    { destination: "uk" },
    { preview: false },
  ] as Partial<LifeOfficeFriendshipScope>[])
    assert.deepEqual(
      readLifeOfficeFriendship({ ...scope, ...wrong }, storage),
      { state: "unavailable" },
    );
  data.set(
    profileKey,
    JSON.stringify({
      ...profile,
      character: { ...profile.character, role: "factory" },
    }),
  );
  assert.deepEqual(readLifeOfficeFriendship(scope, storage), {
    state: "unavailable",
  });
  assert.deepEqual(writes, []);
});
test("only actual cabinet choice then actual Lý Mai can complete the side story", async () => {
  const { data, storage, writes, completeShift, current } = fixture();
  await completeShift();
  const old = new Map(data);
  const guard = locks();
  const act = (
    next:
      | { type: "accept" | "decline" | "deliver" }
      | {
          type: "prepare";
          folderId: "meeting-notes" | "visitor-list" | "supply-inventory";
        },
    presence: LifeOfficeFriendshipPresence,
  ) =>
    writeLifeOfficeFriendship(
      scope,
      { ...next, expected: current(), sceneEpoch: epoch },
      storage,
      guard,
      () => presence,
    );
  assert.equal(
    (await act({ type: "prepare", folderId: "meeting-notes" }, cabinet)).state,
    "invalid",
  );
  assert.equal((await act({ type: "accept" }, cabinet)).state, "unavailable");
  assert.deepEqual(await act({ type: "accept" }, face), {
    state: "accepted",
    revision: 1,
    profileRevision: 1,
  });
  assert.equal((await act({ type: "deliver" }, face)).state, "invalid");
  assert.equal(
    (await act({ type: "prepare", folderId: "meeting-notes" }, face)).state,
    "unavailable",
  );
  assert.equal(
    (await act({ type: "prepare", folderId: "visitor-list" }, cabinet)).state,
    "wrong",
  );
  assert.equal(
    (await act({ type: "prepare", folderId: "supply-inventory" }, cabinet))
      .state,
    "wrong",
  );
  assert.deepEqual(writes, [lifeOfficeFriendshipKey]);
  assert.deepEqual(
    await act({ type: "prepare", folderId: "meeting-notes" }, cabinet),
    { state: "ready", revision: 2, profileRevision: 1 },
  );
  assert.equal((await act({ type: "deliver" }, cabinet)).state, "unavailable");
  const recap = { state: "completed", revision: 3, profileRevision: 1 };
  assert.deepEqual(await act({ type: "deliver" }, face), recap);
  assert.deepEqual(readLifeOfficeFriendship(scope, { ...storage }), recap);
  assert.equal((await act({ type: "deliver" }, face)).state, "invalid");
  assert.deepEqual(writes, Array(3).fill(lifeOfficeFriendshipKey));
  const after = new Map(data);
  after.delete(lifeOfficeFriendshipKey);
  assert.deepEqual(after, old);
});
test("decline wins once across concurrent tabs and leaves H14 unchanged", async () => {
  const { data, storage, completeShift, current, writes } = fixture();
  await completeShift();
  const old = new Map(data);
  const seen: string[] = [];
  const guard = locks(seen);
  const expected = current();
  const [defer, accept] = await Promise.all([
    writeLifeOfficeFriendship(
      scope,
      { type: "decline", expected, sceneEpoch: epoch },
      storage,
      guard,
      () => face,
    ),
    writeLifeOfficeFriendship(
      scope,
      { type: "accept", expected, sceneEpoch: epoch },
      storage,
      guard,
      () => face,
    ),
  ]);
  assert.equal(defer.state, "declined");
  assert.equal(accept.state, "changed");
  assert.equal(current().state, "declined");
  assert.equal(
    (
      await writeLifeOfficeFriendship(
        scope,
        { type: "accept", expected: current(), sceneEpoch: epoch },
        storage,
        guard,
        () => face,
      )
    ).state,
    "invalid",
  );
  assert.deepEqual(
    [...new Set(seen)],
    [profileKey, officeShiftStorageKey, lifeOfficeFriendshipKey],
  );
  assert.deepEqual(writes, [lifeOfficeFriendshipKey]);
  data.delete(lifeOfficeFriendshipKey);
  assert.deepEqual(data, old);
});
test("live player/fixture proofs and profile revision are rechecked before write", async () => {
  const { data, profile, storage, completeShift, current, writes } = fixture();
  await completeShift();
  const action = {
    type: "accept",
    expected: current(),
    sceneEpoch: epoch,
  } satisfies LifeOfficeFriendshipAction;
  const fake: Array<LifeOfficeFriendshipPresence | undefined> = [
    undefined,
    { ...face, active: false },
    { ...face, layered: false },
    { ...face, navigating: true },
    { ...face, sceneEpoch: epoch + 1 },
    { ...face, world: lifeOffice.street },
    { ...face, player: { x: 0, y: 0 } },
    { ...face, approach: { x: 3.8, y: 3.68 } },
    { ...face, target: { ...face.target, id: "other" } },
    { ...face, target: { ...face.target, x: 2.77 } },
    { ...face, target: { ...face.target, visible: false } },
    { ...face, target: { ...face.target, settled: false } },
  ];
  for (const presence of fake)
    assert.equal(
      (
        await writeLifeOfficeFriendship(
          scope,
          action,
          storage,
          locks(),
          () => presence,
        )
      ).state,
      "unavailable",
    );
  assert.equal(
    (
      await writeLifeOfficeFriendship(
        scope,
        action,
        storage,
        undefined,
        () => face,
      )
    ).state,
    "unavailable",
  );
  data.set(profileKey, JSON.stringify({ ...profile, revision: 2 }));
  assert.equal(
    (
      await writeLifeOfficeFriendship(
        scope,
        action,
        storage,
        locks(),
        () => face,
      )
    ).state,
    "changed",
  );
  data.set(
    officeShiftStorageKey,
    JSON.stringify({ version: 1, stage: "booked" }),
  );
  assert.equal(
    (
      await writeLifeOfficeFriendship(
        scope,
        action,
        storage,
        locks(),
        () => face,
      )
    ).state,
    "unavailable",
  );
  assert.deepEqual(writes, []);
});
test("malformed state cannot masquerade as a completed favor or be overwritten", async () => {
  const { data, storage, completeShift, current, writes } = fixture();
  await completeShift();
  const request = {
    type: "accept",
    expected: current(),
    sceneEpoch: epoch,
  } satisfies LifeOfficeFriendshipAction;
  for (const invalid of [
    "{ damaged",
    JSON.stringify({ version: 1, revision: 2, state: "completed" }),
    JSON.stringify({
      version: 1,
      revision: 3,
      state: "completed",
      contact: "not stored",
    }),
  ]) {
    data.set(lifeOfficeFriendshipKey, invalid);
    assert.equal(readLifeOfficeFriendship(scope, storage).state, "unavailable");
    assert.equal(
      (
        await writeLifeOfficeFriendship(
          scope,
          request,
          storage,
          locks(),
          () => face,
        )
      ).state,
      "unavailable",
    );
    assert.equal(data.get(lifeOfficeFriendshipKey), invalid);
  }
  assert.deepEqual(writes, []);
});

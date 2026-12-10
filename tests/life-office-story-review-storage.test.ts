import assert from "node:assert/strict";
import test from "node:test";
import {
  officeStoryReviewTargets as target,
  type OfficeStoryAction,
} from "../packages/core/life-office-story-review.ts";
import {
  commitOfficeStoryReview,
  inspectOfficeStoryReview,
  officeStoryReviewKey,
} from "../apps/web/src/life-office-story-review-storage.ts";
import { officeConflictKey } from "../apps/web/src/life-office-conflict-storage.ts";
import { officeShiftStorageKey } from "../apps/web/src/life-office-shift-storage.ts";

const scope = {
  mode: "life",
  destination: "china",
  role: "office",
  world: target.world,
  storyPreview: true,
} as const;
const offer = { branch: "change-room", record: null } as const;
const encodedH20 = (
  stage: "selected" | "completed",
  branch: "change-room" | "change-time",
) => JSON.stringify({ version: 1, progress: { stage, branch } });
const chooseSolo: OfficeStoryAction = {
  at: target.coworker,
  type: "choose",
  route: "solo",
};
const choosePartner: OfficeStoryAction = {
  at: target.coworker,
  type: "choose",
  route: "partner",
};

function fixture() {
  const records = new Map<string, string>([
    [officeShiftStorageKey, JSON.stringify({ version: 1, stage: "completed" })],
    [officeConflictKey, encodedH20("completed", "change-room")],
    ["lingotrip:life:clock:v1:china", "clock bytes"],
    ["lingotrip:life:wallet:v1:china", "wallet bytes"],
    ["lingotrip:life:character:v1:china", "profile bytes"],
    ["lingotrip:rpg:inventory:beijing:v1", "Travel bytes"],
  ]);
  const writes: string[] = [];
  const order: string[] = [];
  const pending = new Map<string, Promise<unknown>>();
  const storage = {
    getItem: (key: string) => records.get(key) ?? null,
    setItem(key: string, value: string) {
      writes.push(key);
      records.set(key, value);
    },
  };
  const locks = {
    request<T>(name: string, run: (lock: Lock) => T) {
      order.push(name);
      const next = (pending.get(name) ?? Promise.resolve()).then(() =>
        run({ name, mode: "exclusive" }),
      );
      pending.set(
        name,
        next.catch(() => undefined),
      );
      return next;
    },
  } as Pick<LockManager, "request">;
  return { records, writes, order, storage, locks };
}

test("read and commit require an enabled correct scene with the actual H14 and completed H20", async () => {
  const { records, storage, locks, writes } = fixture();
  for (const bad of [
    { ...scope, storyPreview: false },
    { ...scope, role: "student" },
    { ...scope, world: "market" },
  ]) {
    assert.deepEqual(inspectOfficeStoryReview(bad, storage), {
      state: "locked",
    });
    assert.deepEqual(
      await commitOfficeStoryReview(
        bad,
        offer,
        chooseSolo,
        () => true,
        storage,
        locks,
      ),
      { state: "locked" },
    );
  }
  records.set(officeConflictKey, encodedH20("selected", "change-room"));
  assert.deepEqual(inspectOfficeStoryReview(scope, storage), {
    state: "locked",
  });
  assert.deepEqual(
    await commitOfficeStoryReview(
      scope,
      offer,
      chooseSolo,
      () => true,
      storage,
      locks,
    ),
    { state: "locked" },
  );
  records.set(officeConflictKey, encodedH20("completed", "change-room"));
  records.delete(officeShiftStorageKey);
  assert.deepEqual(inspectOfficeStoryReview(scope, storage), {
    state: "locked",
  });
  assert.deepEqual(writes, []);
});

test("only one concurrent choice persists; reload preserves it without touching other saves", async () => {
  const { records, storage, locks, writes, order } = fixture();
  const baseline = [...records];
  const [chosen, stale] = await Promise.all([
    commitOfficeStoryReview(
      scope,
      offer,
      chooseSolo,
      () => true,
      storage,
      locks,
    ),
    commitOfficeStoryReview(
      scope,
      offer,
      choosePartner,
      () => true,
      storage,
      locks,
    ),
  ]);
  assert.equal(chosen.state, "saved");
  assert.deepEqual(stale, { state: "changed" });
  assert.deepEqual(inspectOfficeStoryReview(scope, storage), {
    state: "ready",
    branch: "change-room",
    record: {
      version: 1,
      branch: "change-room",
      route: "solo",
      stage: "chosen",
    },
  });
  assert.deepEqual(order, [
    officeShiftStorageKey,
    officeShiftStorageKey,
    officeConflictKey,
    officeStoryReviewKey,
    officeConflictKey,
    officeStoryReviewKey,
  ]);
  assert.deepEqual(writes, [officeStoryReviewKey]);
  for (const [key, value] of baseline) assert.equal(records.get(key), value);
});

test("live presence, changed authoritative branch, bad storage and missing locks never commit", async () => {
  const { records, storage, locks, writes } = fixture();
  let near = true;
  const stalePresence = commitOfficeStoryReview(
    scope,
    offer,
    chooseSolo,
    () => near,
    storage,
    locks,
  );
  near = false;
  assert.deepEqual(await stalePresence, { state: "changed" });
  records.set(officeConflictKey, encodedH20("completed", "change-time"));
  assert.deepEqual(
    await commitOfficeStoryReview(
      scope,
      offer,
      chooseSolo,
      () => true,
      storage,
      locks,
    ),
    { state: "changed" },
  );
  assert.deepEqual(
    await commitOfficeStoryReview(
      scope,
      { ...offer, branch: "change-time" },
      chooseSolo,
      () => true,
      storage,
    ),
    { state: "unavailable" },
  );
  records.set(
    officeStoryReviewKey,
    JSON.stringify({
      version: 1,
      branch: "change-room",
      route: "solo",
      stage: "chosen",
    }),
  );
  assert.deepEqual(inspectOfficeStoryReview(scope, storage), {
    state: "invalid",
  });
  records.set(officeStoryReviewKey, "{");
  assert.deepEqual(
    await commitOfficeStoryReview(
      scope,
      { ...offer, branch: "change-time" },
      chooseSolo,
      () => true,
      storage,
      locks,
    ),
    { state: "invalid" },
  );
  assert.equal(records.get(officeStoryReviewKey), "{");
  assert.deepEqual(writes, []);
});

test("an incorrect review has no write; successful solo answer requires the real workstation and keeps H20 intact", async () => {
  const { records, storage, locks, writes } = fixture();
  const h20 = records.get(officeConflictKey);
  const picked = await commitOfficeStoryReview(
    scope,
    offer,
    chooseSolo,
    () => true,
    storage,
    locks,
  );
  assert.ok(picked.state === "saved");
  const frozen = { ...offer, record: picked.record };
  const request = (
    at: typeof target.workstation | typeof target.coworker,
    answer: "change-room" | "change-time",
  ) =>
    commitOfficeStoryReview(
      scope,
      frozen,
      { type: "answer", at, answer },
      () => true,
      storage,
      locks,
    );
  assert.equal(
    (await request(target.workstation, "change-time")).state,
    "wrong",
  );
  assert.notEqual(
    (await request(target.coworker, "change-room")).state,
    "saved",
  );
  assert.deepEqual(writes, [officeStoryReviewKey]);
  const result = await request(target.workstation, "change-room");
  assert.ok(result.state === "saved");
  assert.equal(result.record.stage, "completed");
  assert.equal(records.get(officeConflictKey), h20);
  assert.deepEqual(writes, [officeStoryReviewKey, officeStoryReviewKey]);
});

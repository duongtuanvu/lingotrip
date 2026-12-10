import assert from "node:assert/strict";
import test from "node:test";
import { officeConflictReports } from "../packages/core/life-office-conflict.ts";
import {
  decodeOfficeStoryReview,
  nextOfficeStoryReview,
  officeStoryReviewTargets as targets,
  officeStoryRoutes,
  type OfficeStoryAction,
  type OfficeStoryBranch,
  type OfficeStoryRecord,
} from "../packages/core/life-office-story-review.ts";
import { lifeOfficeWorld } from "../packages/core/life-office-world.ts";

test("each goal keeps both routes and each target is a real office entity", () => {
  assert.equal(targets.world, lifeOfficeWorld.id);
  assert.equal(
    lifeOfficeWorld.entities.find((e) => e.id === targets.coworker)?.kind,
    "npc",
  );
  assert.equal(
    lifeOfficeWorld.entities.find((e) => e.id === targets.workstation)?.kind,
    "object",
  );
  assert.deepEqual(officeStoryRoutes("friends"), ["partner", "solo"]);
  for (const goal of ["career", "independence", undefined]) {
    assert.deepEqual(officeStoryRoutes(goal), ["solo", "partner"]);
  }
});

test("both authentic reports can complete through both signed choices at only the chosen fixture", () => {
  for (const branch of ["change-room", "change-time"] as const) {
    assert(officeConflictReports[branch].zh);
    for (const route of officeStoryRoutes("friends")) {
      const selection = nextOfficeStoryReview(branch, null, {
        type: "choose",
        at: targets.coworker,
        route,
      });
      assert(selection.state === "saved");
      const chosen = Object.freeze(selection.record);
      assert.deepEqual(chosen, { version: 1, branch, route, stage: "chosen" });
      const here = route === "solo" ? targets.workstation : targets.coworker;
      const elsewhere =
        route === "solo" ? targets.coworker : targets.workstation;

      assert.deepEqual(
        nextOfficeStoryReview(branch, chosen, {
          type: "answer",
          at: elsewhere,
          answer: branch,
        }),
        { state: "invalid" },
      );
      for (const answer of [
        "keep-original",
        branch === "change-room" ? "change-time" : "change-room",
      ] as const) {
        assert.deepEqual(
          nextOfficeStoryReview(branch, chosen, {
            type: "answer",
            at: here,
            answer,
          }),
          { state: "wrong" },
        );
      }

      const completed = nextOfficeStoryReview(branch, chosen, {
        type: "answer",
        at: here,
        answer: branch,
      });
      assert.deepEqual(completed, {
        state: "saved",
        record: { ...chosen, stage: "completed" },
      });
      assert.equal(chosen.stage, "chosen");
      assert(completed.state === "saved");
      assert.deepEqual(
        nextOfficeStoryReview(branch, completed.record, {
          type: "answer",
          at: here,
          answer: branch,
        }),
        { state: "changed" },
      );
    }
  }
});

test("an answer before choosing, a second choice and a changed H20 result cannot write", () => {
  const branch = "change-time";
  const chosen = {
    version: 1,
    branch,
    route: "partner",
    stage: "chosen",
  } as const;
  const answer = {
    type: "answer",
    at: targets.coworker,
    answer: branch,
  } as const;
  const swap = { type: "choose", at: targets.coworker, route: "solo" } as const;
  assert.deepEqual(nextOfficeStoryReview(branch, null, answer), {
    state: "changed",
  });
  assert.deepEqual(nextOfficeStoryReview(branch, chosen, swap), {
    state: "changed",
  });
  assert.deepEqual(nextOfficeStoryReview("change-room", chosen, answer), {
    state: "changed",
  });
});

test("invalid actions and an unverified branch or tampered save cannot write", () => {
  for (const action of [
    null,
    {},
    { type: "choose", at: targets.workstation, route: "solo" },
    { type: "choose", at: targets.coworker, route: "both" },
    { type: "choose", at: targets.coworker, route: "solo", reward: true },
    { type: "answer", at: targets.coworker, answer: "unknown" },
    { type: "answer", at: "life-office-exit", answer: "change-room" },
  ]) {
    assert.deepEqual(
      nextOfficeStoryReview("change-room", null, action as OfficeStoryAction),
      { state: "invalid" },
    );
  }
  const choose = {
    type: "choose",
    at: targets.coworker,
    route: "solo",
  } as const;
  assert.deepEqual(
    nextOfficeStoryReview("keep-original" as OfficeStoryBranch, null, choose),
    { state: "invalid" },
  );
  assert.deepEqual(
    nextOfficeStoryReview(
      "change-room",
      { version: 0 } as unknown as OfficeStoryRecord,
      choose,
    ),
    { state: "invalid" },
  );
});

test("saved rows decode to a new canonical record, without permitting extra evidence fields", () => {
  const row = Object.freeze({
    version: 1,
    branch: "change-time",
    route: "partner",
    stage: "completed",
  });
  const decoded = decodeOfficeStoryReview(row);
  assert.deepEqual(decoded, row);
  assert.notEqual(decoded, row);
  for (const invalid of [
    null,
    [],
    { ...row, version: "1" },
    { ...row, branch: "keep-original" },
    { ...row, route: "friends" },
    { ...row, stage: "rewarded" },
    { ...row, week: 1 },
    Object.create(row),
  ]) {
    assert.equal(decodeOfficeStoryReview(invalid), undefined);
  }
});

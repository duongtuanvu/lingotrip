import assert from "node:assert/strict";
import test from "node:test";
import type { LifeCharacter } from "../packages/core/life-character.ts";
import {
  planLifeStory,
  type LifeStoryEvidence,
} from "../packages/core/life-story-plan.ts";

const profile = {
  name: "Trang An",
  look: "traveler-female",
  destination: "china",
  role: "logistics",
  beginning: "arrival",
  goal: "career",
} as const satisfies LifeCharacter;

const noProof = Object.freeze({
  logisticsPaid: false,
  marketMet: false,
  officeReported: false,
  officeHelped: false,
  officeConflict: false,
  mealCooked: false,
} satisfies LifeStoryEvidence);

test("the plan is confined to well-formed Beijing logistics and office profiles", () => {
  for (const invalid of [
    null,
    {},
    { ...profile, role: "student" },
    { ...profile, role: "factory" },
    { ...profile, destination: "uk" },
    { ...profile, goal: "unknown" },
    { ...profile, beginning: "unknown" },
    { ...profile, name: "@" },
  ]) {
    assert.equal(planLifeStory(invalid, noProof), undefined);
  }
  assert.equal(planLifeStory(profile, noProof)?.heading, "Kế hoạch cuộc sống");
  assert(planLifeStory({ ...profile, role: "office" }, noProof));
});

test("the authored intro fits all four actual starts without changing the selected goals", () => {
  const cases = [
    ["logistics", "arrival", /sân bay Bắc Kinh/],
    ["logistics", "settling", /sảnh khách sạn/],
    ["office", "arrival", /sân bay Bắc Kinh/],
    ["office", "settling", /ghé Văn phòng Đông Thành/],
  ] as const;
  for (const [role, beginning, landmark] of cases) {
    const view = planLifeStory({ ...profile, role, beginning }, noProof);
    assert(view);
    assert.match(view.intro, landmark);
    assert.doesNotMatch(view.intro, /Hành trình của bạn bắt đầu ở/u);
    assert.equal(view.goalLabel, "Giao tiếp tốt ở nơi làm việc");
    assert(view.steps.every((step) => !step.complete));
  }
});

test("goals reorder the same stable role activities without adding or resetting evidence", () => {
  for (const [role, firstForGoal, expectedIds] of [
    [
      "logistics",
      ["logistics-paid", "market-met", "meal-cooked"],
      ["logistics-paid", "market-met", "meal-cooked"],
    ],
    [
      "office",
      ["office-reported", "office-helped", "office-conflict"],
      ["office-reported", "office-conflict", "office-helped"],
    ],
  ] as const) {
    const received = Object.freeze({ ...noProof, mealCooked: true });
    const newProfile = Object.freeze({ ...profile, role });
    for (const [i, goal] of (
      ["career", "friends", "independence"] as const
    ).entries()) {
      const view = planLifeStory({ ...newProfile, goal }, received);
      assert(view);
      assert.equal(view.steps[0]?.id, firstForGoal[i]);
      assert.deepEqual(
        new Set(view.steps.map(({ id }) => id)),
        new Set(expectedIds),
      );
      assert.deepEqual(
        view.steps.filter(({ complete }) => complete).map(({ id }) => id),
        role === "logistics" ? ["meal-cooked"] : [],
      );
    }
    assert.equal(newProfile.goal, "career");
    assert.equal(received.mealCooked, true);
  }
});

test("meeting Tôn Mỹ requires completed paid work and is never counted from another role", () => {
  const c = { ...profile, goal: "friends" };
  const blocked = planLifeStory(c, { ...noProof, marketMet: true });
  assert.equal(blocked?.steps[0]?.complete, false);
  assert.match(blocked?.steps[0]?.detail ?? "", /nhận tiền công/);
  const merelyPaid = planLifeStory(c, { ...noProof, logisticsPaid: true });
  assert.equal(merelyPaid?.steps[0]?.complete, false);
  assert.match(merelyPaid?.steps[0]?.detail ?? "", /sạp trái cây/);
  const met = planLifeStory(c, {
    ...noProof,
    marketMet: true,
    logisticsPaid: true,
    officeReported: true,
  });
  assert.deepEqual(
    met?.steps.filter(({ complete }) => complete).map(({ id }) => id),
    ["market-met", "logistics-paid"],
  );
});

test("office follow-ups require the actual first report and either follow-up remains separately verifiable", () => {
  const c = { ...profile, role: "office", goal: "friends" };
  const blocked = planLifeStory(c, {
    ...noProof,
    officeHelped: true,
    officeConflict: true,
    logisticsPaid: true,
  });
  assert(blocked?.steps.every(({ complete }) => !complete));
  assert.match(blocked?.steps[0]?.detail ?? "", /báo lại lịch họp/);
  const helped = planLifeStory(c, {
    ...noProof,
    officeReported: true,
    officeHelped: true,
  });
  assert.deepEqual(
    helped?.steps.filter(({ complete }) => complete).map(({ id }) => id),
    ["office-helped", "office-reported"],
  );
  assert.match(helped?.steps[0]?.detail ?? "", /tủ hồ sơ/);
  const changedTime = planLifeStory(c, {
    ...noProof,
    officeReported: true,
    officeConflict: true,
  });
  assert.deepEqual(
    changedTime?.steps.filter(({ complete }) => complete).map(({ id }) => id),
    ["office-reported", "office-conflict"],
  );
});

test("only literal proven booleans mark a milestone, and replanning is deterministic", () => {
  const corrupted = {
    ...noProof,
    logisticsPaid: "true",
    marketMet: true,
    mealCooked: 1,
  } as unknown as LifeStoryEvidence;
  const result = planLifeStory(profile, corrupted);
  assert(result?.steps.every(({ complete }) => !complete));
  assert.deepEqual(result, planLifeStory(profile, corrupted));
});

test("office independence starts with the schedule conflict, never a paid housing step", () => {
  const c = { ...profile, role: "office", goal: "independence" };
  const view = planLifeStory(c, {
    ...noProof,
    officeConflict: true,
    mealCooked: true,
  });
  assert.deepEqual(
    view?.steps.map(({ id }) => id),
    ["office-conflict", "office-reported", "office-helped"],
  );
  assert.equal(view?.steps[0]?.complete, false);
  assert.match(view?.steps[0]?.detail ?? "", /báo lại lịch họp của ca đầu/);
  const ready = planLifeStory(c, { ...noProof, officeReported: true });
  assert.equal(ready?.steps[0]?.complete, false);
  assert.match(ready?.steps[0]?.detail ?? "", /đổi phòng hoặc đổi giờ họp/);
});

test("logistics uses the conditional sugar weighing step and the exact cooking quantities", () => {
  const view = planLifeStory(profile, noProof);
  assert.match(
    view?.steps.find(({ id }) => id === "logistics-paid")?.detail ?? "",
    /Nếu cô ấy yêu cầu chuẩn bị đường trắng, bạn hãy cân đủ 500 gam đường/,
  );
  assert.match(
    view?.steps.find(({ id }) => id === "meal-cooked")?.detail ?? "",
    /hai quả cà chua và hai quả trứng gà/,
  );
});

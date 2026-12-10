import { lifeOffice } from "./life-office-world.ts";

export const officeStoryReviewTargets = {
  coworker: lifeOffice.coworker,
  workstation: "life-office-workstation",
  world: lifeOffice.world,
} as const;

export type OfficeStoryRoute = "solo" | "partner";
export type OfficeStoryBranch = "change-room" | "change-time";
export type OfficeStoryRecord = Readonly<{
  version: 1;
  branch: OfficeStoryBranch;
  route: OfficeStoryRoute;
  stage: "chosen" | "completed";
}>;
export type OfficeStoryAction =
  | Readonly<{
      type: "choose";
      at: typeof officeStoryReviewTargets.coworker;
      route: OfficeStoryRoute;
    }>
  | Readonly<{
      type: "answer";
      at:
        | typeof officeStoryReviewTargets.coworker
        | typeof officeStoryReviewTargets.workstation;
      answer: OfficeStoryBranch | "keep-original";
    }>;

export const officeStoryRouteCopy = {
  solo: {
    title: "Tự rà soát tại bàn làm việc",
    detail:
      "Bạn hãy đến bàn làm việc và chọn câu tiếng Trung ghi đúng giờ họp và số phòng đã xác nhận.",
  },
  partner: {
    title: "Luyện báo lịch cùng Lý Mai",
    detail:
      "Bạn hãy chọn câu tiếng Trung ghi đúng giờ họp và số phòng để báo lại cho Lý Mai.",
  },
} as const;

export function officeStoryRoutes(goal: unknown): readonly OfficeStoryRoute[] {
  return goal === "friends" ? ["partner", "solo"] : ["solo", "partner"];
}

const isBranch = (value: unknown): value is OfficeStoryBranch =>
  value === "change-room" || value === "change-time";
const isRoute = (value: unknown): value is OfficeStoryRoute =>
  value === "solo" || value === "partner";
const object = (value: unknown): Record<string, unknown> | undefined =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
const exact = (record: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(record).length === keys.length &&
  keys.every((key) => Object.hasOwn(record, key));

export function decodeOfficeStoryReview(
  value: unknown,
): OfficeStoryRecord | undefined {
  const row = object(value);
  if (
    !row ||
    !exact(row, ["version", "branch", "route", "stage"]) ||
    row.version !== 1 ||
    !isBranch(row.branch) ||
    !isRoute(row.route) ||
    (row.stage !== "chosen" && row.stage !== "completed")
  )
    return;
  return { version: 1, branch: row.branch, route: row.route, stage: row.stage };
}

type OfficeStoryResult =
  | Readonly<{ state: "saved"; record: OfficeStoryRecord }>
  | Readonly<{ state: "wrong" | "changed" | "invalid" }>;

/** The branch comes from a separately verified, completed H20 report. */
export function nextOfficeStoryReview(
  branch: OfficeStoryBranch,
  current: OfficeStoryRecord | null,
  action: OfficeStoryAction,
): OfficeStoryResult {
  const input = object(action);
  if (!isBranch(branch) || !input) return { state: "invalid" };
  const existing = current === null ? null : decodeOfficeStoryReview(current);
  if (existing === undefined) return { state: "invalid" };
  if (existing && existing.branch !== branch) return { state: "changed" };

  if (input.type === "choose") {
    if (
      !exact(input, ["type", "at", "route"]) ||
      input.at !== officeStoryReviewTargets.coworker ||
      !isRoute(input.route)
    )
      return { state: "invalid" };
    if (existing) return { state: "changed" };
    return {
      state: "saved",
      record: { version: 1, branch, route: input.route, stage: "chosen" },
    };
  }

  if (
    input.type !== "answer" ||
    !exact(input, ["type", "at", "answer"]) ||
    (input.at !== officeStoryReviewTargets.coworker &&
      input.at !== officeStoryReviewTargets.workstation) ||
    (!isBranch(input.answer) && input.answer !== "keep-original")
  )
    return { state: "invalid" };
  if (!existing || existing.stage === "completed") return { state: "changed" };

  const expectedAt =
    existing.route === "solo"
      ? officeStoryReviewTargets.workstation
      : officeStoryReviewTargets.coworker;
  if (input.at !== expectedAt) return { state: "invalid" };
  if (input.answer !== branch) return { state: "wrong" };
  return { state: "saved", record: { ...existing, stage: "completed" } };
}

import {
  decodeOfficeStoryReview,
  nextOfficeStoryReview,
  type OfficeStoryAction,
  type OfficeStoryRecord,
} from "../../../packages/core/life-office-story-review.ts";
import {
  isOfficeShiftEligible,
  type OfficeShiftScope,
} from "../../../packages/core/life-office-shift.ts";
import {
  officeConflictKey,
  readOfficeConflict,
} from "./life-office-conflict-storage.ts";
import { officeShiftStorageKey } from "./life-office-shift-storage.ts";

import { lifeCharacterStorageKey } from "./life-character-save.ts";

type IO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
type Scope = OfficeShiftScope & Readonly<{ storyPreview: boolean }>;
type Offer = Readonly<{
  branch: OfficeStoryRecord["branch"];
  record: OfficeStoryRecord | null;
}>;
export type OfficeStoryReviewView =
  | ({ state: "ready" } & Offer)
  | { state: "locked" | "invalid" | "unavailable" };

export const officeStoryReviewKey =
  "lingotrip:life:story:v1:china:office-review";

function supported(scope: Scope) {
  return scope?.storyPreview === true && isOfficeShiftEligible(scope);
}

export function inspectOfficeStoryReview(
  scope: Scope,
  storage: IO,
): OfficeStoryReviewView {
  if (!supported(scope)) return { state: "locked" };
  const h20 = readOfficeConflict(scope, storage);
  if (h20.state !== "ready") return { state: h20.state };
  if (h20.progress.stage !== "completed") return { state: "locked" };
  const { branch } = h20.progress;
  let raw: string | null;
  try {
    raw = storage.getItem(officeStoryReviewKey);
  } catch {
    return { state: "unavailable" };
  }
  if (raw === null) return { state: "ready", branch, record: null };
  try {
    const record = decodeOfficeStoryReview(JSON.parse(raw));
    return record?.branch === branch
      ? { state: "ready", branch, record }
      : { state: "invalid" };
  } catch {
    return { state: "invalid" };
  }
}

function sameOffer(expected: Offer, current: Offer) {
  if (!expected || expected.branch !== current.branch) return false;
  if (expected.record === null) return current.record === null;
  const a = decodeOfficeStoryReview(expected.record);
  const b = current.record;
  return (
    !!a &&
    !!b &&
    a.branch === b.branch &&
    a.route === b.route &&
    a.stage === b.stage
  );
}

export async function commitOfficeStoryReview(
  scope: Scope,
  expected: Offer,
  action: OfficeStoryAction,
  near: () => boolean,
  storage: IO,
  locks?: Locks,
  canApply?: () => boolean,
) {
  if (!supported(scope)) return { state: "locked" } as const;
  if (!locks) return { state: "unavailable" } as const;
  // Preserve the same lock order as H20 and snapshot caller data before waiting.
  const expectedOffer = {
    branch: expected?.branch,
    record:
      expected?.record === null
        ? null
        : decodeOfficeStoryReview(expected?.record),
  };
  const requestedAction = { ...action };
  try {
    const apply = () =>
      locks.request(officeShiftStorageKey, () =>
        locks.request(officeConflictKey, () =>
          locks.request(officeStoryReviewKey, () => {
            if (canApply && canApply() !== true)
              return { state: "changed" } as const;
            const current = inspectOfficeStoryReview(scope, storage);
            if (current.state !== "ready") return current;
            if (
              !expectedOffer.branch ||
              expectedOffer.record === undefined ||
              !sameOffer(
                { branch: expectedOffer.branch, record: expectedOffer.record },
                current,
              ) ||
              near() !== true
            )
              return { state: "changed" } as const;
            const next = nextOfficeStoryReview(
              current.branch,
              current.record,
              requestedAction,
            );
            if (next.state === "saved")
              storage.setItem(
                officeStoryReviewKey,
                JSON.stringify(next.record),
              );
            return next;
          }),
        ),
      );
    return await (canApply
      ? locks.request(lifeCharacterStorageKey("china"), apply)
      : apply());
  } catch {
    return { state: "unavailable" } as const;
  }
}

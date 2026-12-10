import {
  lifeOffice,
  lifeOfficeWorld,
} from "../../../packages/core/life-office-world.ts";
import {
  canStand,
  distance,
  type Point,
} from "../../../packages/core/world.ts";
import { loadLifeCharacter } from "./life-character-save.ts";
import {
  lifeOfficeFriendshipCorrectFolder,
  lifeOfficeFriendshipFixture,
  lifeOfficeFriendshipFolders,
  type LifeOfficeFriendshipFolderId,
} from "./life-office-friendship-copy.ts";
import { officeLayout } from "./life-office-layout.ts";
import {
  officeShiftStorageKey,
  readOfficeShift,
} from "./life-office-shift-storage.ts";

export const lifeOfficeFriendshipKey =
  "lingotrip:life:event:v1:china:office-friendship";
export type LifeOfficeFriendshipScope = Readonly<{
  mode: unknown;
  destination: unknown;
  world: unknown;
  role: unknown;
  preview: unknown;
}>;
export type LifeOfficeFriendshipPresence = LifeOfficeFriendshipScope &
  Readonly<{
    active: boolean;
    layered: boolean;
    navigating: boolean;
    sceneEpoch: number;
    player: Point;
    approach: Point;
    target: Point &
      Readonly<{ id: string; visible: boolean; settled: boolean }>;
  }>;
type Submitted = "accepted" | "ready" | "completed" | "declined";
type State = "offered" | Submitted;
type Version = Readonly<{ revision: number; profileRevision: number }>;
export type LifeOfficeFriendshipAvailable = Version &
  Readonly<{ state: State }>;
export type LifeOfficeFriendshipView =
  | LifeOfficeFriendshipAvailable
  | Readonly<{ state: "unavailable" }>;
export type LifeOfficeFriendshipAction = Readonly<{
  expected: LifeOfficeFriendshipAvailable;
  sceneEpoch: number;
}> &
  (
    | Readonly<{ type: "accept" | "decline" | "deliver" }>
    | Readonly<{ type: "prepare"; folderId: LifeOfficeFriendshipFolderId }>
  );
export type LifeOfficeFriendshipWrite =
  | LifeOfficeFriendshipView
  | Readonly<{ state: "invalid" | "changed" | "wrong" }>;
type Row = Readonly<{ version: 1; revision: number; state: Submitted }>;
type IO = Pick<Storage, "getItem" | "setItem">;
type Locks = Pick<LockManager, "request">;
const office = {
  mode: "life",
  destination: "china",
  world: lifeOffice.world,
  role: "office",
} as const;
const profileKey = "lingotrip:life:character:v1:china";
const layout = officeLayout(lifeOfficeWorld);
const colleague = layout.entities.find(({ id }) => id === lifeOffice.coworker);
const colleagueApproach = layout.navigation?.approaches[lifeOffice.coworker];
const unavailable = { state: "unavailable" } as const;

function scopeMatches(scope?: LifeOfficeFriendshipScope) {
  return (
    scope?.mode === office.mode &&
    scope.destination === office.destination &&
    scope.world === office.world &&
    scope.role === office.role &&
    scope.preview === true
  );
}
function finite(point?: Point) {
  return !!point && Number.isFinite(point.x) && Number.isFinite(point.y);
}
function correctPresence(
  action: LifeOfficeFriendshipAction,
  live?: LifeOfficeFriendshipPresence,
) {
  if (
    !scopeMatches(live) ||
    !live ||
    live.active !== true ||
    live.layered !== true ||
    live.navigating !== false ||
    live.sceneEpoch !== action.sceneEpoch ||
    live.target?.visible !== true ||
    live.target?.settled !== true ||
    !finite(live.target) ||
    !finite(live.approach) ||
    !finite(live.player) ||
    !canStand(layout, live.player)
  )
    return false;
  const { id, at, approach } =
    action.type === "prepare"
      ? lifeOfficeFriendshipFixture
      : { id: lifeOffice.coworker, at: colleague, approach: colleagueApproach };
  return (
    !!at &&
    !!approach &&
    live.target.id === id &&
    distance(live.target, at) <= 0.12 &&
    distance(live.approach, approach) <= 0.12 &&
    distance(live.player, approach) <= 0.42
  );
}
function validRevision(n: unknown): n is number {
  return typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
}
function decode(input: unknown): Row | undefined {
  if (!input || typeof input !== "object" || Array.isArray(input)) return;
  const record = input as Record<string, unknown>;
  if (
    Object.keys(record).length !== 3 ||
    record.version !== 1 ||
    !validRevision(record.revision)
  )
    return;
  const stage = record.state;
  const valid =
    stage === "declined" || stage === "accepted"
      ? record.revision === 1
      : stage === "ready"
        ? record.revision === 2
        : stage === "completed"
          ? record.revision === 3
          : false;
  if (valid)
    return { version: 1, revision: record.revision, state: stage as Submitted };
}
function load(scope: LifeOfficeFriendshipScope | undefined, storage: IO) {
  if (!scopeMatches(scope)) return;
  const profile = loadLifeCharacter(office.destination, storage);
  if (profile.state !== "saved" || profile.value.character.role !== office.role)
    return;
  // H14 saves a verified terminal stage, not a date. Do not infer attendance,
  // another shift or a wage from the current clock or from this side story.
  const source = readOfficeShift(office, storage);
  if (source.state !== "ready" || source.stage !== "completed") return;
  const raw = storage.getItem(lifeOfficeFriendshipKey);
  const row = raw === null ? undefined : decode(JSON.parse(raw));
  if (raw !== null && !row) return;
  return {
    row,
    view: {
      revision: row?.revision ?? 0,
      profileRevision: profile.value.revision,
      state: row?.state ?? "offered",
    } satisfies LifeOfficeFriendshipAvailable,
  };
}
export function readLifeOfficeFriendship(
  scope: LifeOfficeFriendshipScope | undefined,
  storage: IO,
): LifeOfficeFriendshipView {
  try {
    return load(scope, storage)?.view ?? unavailable;
  } catch {
    return unavailable;
  }
}
export async function writeLifeOfficeFriendship(
  scope: LifeOfficeFriendshipScope | undefined,
  action: LifeOfficeFriendshipAction,
  storage: IO,
  locks: Locks | undefined,
  getPresence: () => LifeOfficeFriendshipPresence | undefined,
): Promise<LifeOfficeFriendshipWrite> {
  if (!scopeMatches(scope) || !locks) return unavailable;
  if (
    !action ||
    !action.expected ||
    !validRevision(action.sceneEpoch) ||
    !validRevision(action.expected.revision) ||
    !validRevision(action.expected.profileRevision) ||
    action.expected.profileRevision === 0
  )
    return { state: "invalid" };
  const picked = { ...action, expected: { ...action.expected } };
  try {
    return await locks.request(profileKey, () =>
      locks.request(officeShiftStorageKey, () =>
        locks.request(
          lifeOfficeFriendshipKey,
          (): LifeOfficeFriendshipWrite => {
            const live = load(scope, storage);
            if (!live || !correctPresence(picked, getPresence()))
              return unavailable;
            const { state, revision, profileRevision } = live.view;
            if (
              picked.expected.state !== state ||
              picked.expected.revision !== revision ||
              picked.expected.profileRevision !== profileRevision
            )
              return { state: "changed" };
            let next: Submitted;
            if (picked.type === "accept" && state === "offered")
              next = "accepted";
            else if (picked.type === "decline" && state === "offered")
              next = "declined";
            else if (picked.type === "prepare" && state === "accepted") {
              if (
                !lifeOfficeFriendshipFolders.some(
                  ({ id }) => id === picked.folderId,
                )
              )
                return { state: "invalid" };
              if (picked.folderId !== lifeOfficeFriendshipCorrectFolder)
                return { state: "wrong" };
              next = "ready";
            } else if (picked.type === "deliver" && state === "ready")
              next = "completed";
            else return { state: "invalid" };
            const row = {
              version: 1,
              revision: revision + 1,
              state: next,
            } satisfies Row;
            // The record is this optional dialogue only: no credit, XP or clock mutation.
            storage.setItem(lifeOfficeFriendshipKey, JSON.stringify(row));
            return { state: next, revision: row.revision, profileRevision };
          },
        ),
      ),
    );
  } catch {
    return unavailable;
  }
}

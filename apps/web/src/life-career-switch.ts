import type {
  LifeCharacter,
  LifeDestination,
} from "../../../packages/core/life-character.ts";
import {
  lifeCharacterStorageKey,
  loadLifeCharacter,
  saveLifeCharacter,
  type LifeRecord,
} from "./life-character-save.ts";
import { lifeClockStorageKey } from "./life-clock-storage.ts";
import {
  inspectLogisticsDeparture,
  legacyLogisticsKey,
} from "./life-logistics-storage.ts";

export type LifeCareerSwitchScope = Readonly<{
  destination: LifeDestination;
  world: string;
  storyPreview: boolean;
  fromRole: LifeCharacter["role"];
}>;

type Career = Extract<LifeCharacter["role"], "office" | "logistics">;
type Status = Readonly<{
  state:
    | "locked"
    | "unfinished-shift"
    | "unpaid"
    | "invalid"
    | "unavailable"
    | "changed";
}>;
export type LifeCareerSwitchView =
  | Readonly<{ state: "ready"; record: LifeRecord; target: Career }>
  | Status;
export type LifeCareerSwitchWrite =
  | Readonly<{ state: "saved"; value: LifeRecord }>
  | Status;
type ReadStorage = Pick<Storage, "getItem">;
type StorageIO = ReadStorage & Pick<Storage, "setItem">;
type Locks = Pick<LockManager, "request">;

const street = { destination: "china", world: "dongcheng" } as const;

function opposite(scope?: LifeCareerSwitchScope): Career | undefined {
  if (
    scope?.destination !== street.destination ||
    scope.world !== street.world ||
    scope.storyPreview !== true
  )
    return;
  if (scope.fromRole === "logistics") return "office";
  if (scope.fromRole === "office") return "logistics";
}

/** Preview the current option without rewriting a profile, clock or career record. */
export function inspectLifeCareerSwitch(
  scope: LifeCareerSwitchScope,
  storage: ReadStorage,
): LifeCareerSwitchView {
  const target = opposite(scope);
  if (!target) return { state: "locked" };
  const snapshot = loadLifeCharacter(street.destination, {
    getItem: (key) => storage.getItem(key),
    setItem() {
      throw new Error("Career switch inspection is read-only");
    },
  });
  if (snapshot.state !== "saved")
    return { state: snapshot.state === "empty" ? "locked" : snapshot.state };
  const record = snapshot.value;
  if (record.character.role !== scope.fromRole) return { state: "changed" };
  if (record.revision === Number.MAX_SAFE_INTEGER) return { state: "invalid" };
  if (scope.fromRole === "logistics") {
    const departure = inspectLogisticsDeparture(storage);
    if (departure !== "clear") return { state: departure };
  }
  return { state: "ready", record, target };
}

export async function saveLifeCareerSwitch(
  scope: LifeCareerSwitchScope,
  expectedRevision: number,
  target: unknown,
  storage: StorageIO,
  locks: Locks | undefined,
  canApply: () => boolean,
): Promise<LifeCareerSwitchWrite> {
  const expected = opposite(scope);
  if (!expected) return { state: "locked" };
  if (
    target !== expected ||
    !Number.isSafeInteger(expectedRevision) ||
    expectedRevision < 1 ||
    typeof canApply !== "function"
  )
    return { state: "invalid" };

  const clockKey = lifeClockStorageKey(street);
  if (!locks || !clockKey) return { state: "unavailable" };
  const selection = { ...scope };
  try {
    // Serialize profile changes with Studio/wardrobe; preserve the canonical
    // clock -> logistics order used by the outstanding work/pay writers.
    return await locks.request(
      lifeCharacterStorageKey(street.destination),
      () =>
        locks.request(clockKey, () =>
          locks.request(legacyLogisticsKey, (): LifeCareerSwitchWrite => {
            if (canApply() !== true) return { state: "changed" };
            const live = inspectLifeCareerSwitch(selection, storage);
            if (live.state !== "ready") return live;
            if (
              live.record.revision !== expectedRevision ||
              live.target !== target
            )
              return { state: "changed" };
            const saved = saveLifeCharacter(
              { ...live.record.character, role: live.target },
              expectedRevision,
              storage,
            );
            if (saved.state === "saved") return saved;
            return { state: saved.state === "empty" ? "changed" : saved.state };
          }),
        ),
    );
  } catch {
    return { state: "unavailable" };
  }
}

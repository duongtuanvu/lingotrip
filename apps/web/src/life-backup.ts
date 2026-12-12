import {
  lifeRoles,
  type LifeDestination,
} from "../../../packages/core/life-character.ts";
import {
  lifeCharacterStorageKey,
  loadLifeCharacter,
} from "./life-character-save.ts";
import { loadLifeClock } from "./life-clock-storage.ts";
import { loadLifeWallet } from "./life-wallet-storage.ts";
import { openLifeWalk } from "./life-walk-save.ts";
import { resolveLifeFeatures } from "./life-features.ts";

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const prefix = "lingotrip:life:";
export const maxBackupBytes = 2 * 1024 * 1024;
// Explicit allowlist keeps credentials, Travel data and unrelated origin storage out.
const beijingKeys = [
  "bistro-visit:v1:china",
  "cafe-visit:v1:china",
  "career:logistics:v1:china",
  "career:logistics:v2:china",
  "career:restaurant:v1:china",
  "career:retail:v1:china",
  "career:retail:v1:refusal:china",
  "career:retail:v1:substitute:china",
  "career:v1:china:dispatch-destination",
  "career:v1:china:dispatch-exception",
  "career:v1:china:factory-quality",
  "career:v1:china:factory-quarantine",
  "career:v1:china:hotel-checkout",
  "career:v1:china:hotel-late-checkout",
  "career:v1:china:office-conflict",
  "career:v1:china:office-meeting",
  "career:v1:china:order-check",
  "career:v1:china:student-classroom",
  "career:v1:china:student-orientation",
  "event:v1:china:dongcheng-route-card",
  "event:v1:china:dongzhimen-simulated-train",
  "event:v1:china:home-checkin",
  "event:v1:china:market-urgent-parcel",
  "event:v1:china:office-friendship",
  "event:v1:china:sun-first-paid-handoff",
  "event:v1:china:sun-friendship-birthday",
  "event:v1:china:sun-market-appointment",
  "event:v1:china:sun-packing-tape",
  "event:v1:china:sun-restaurant-invitation",
  "event:v1:china:sun-shared-dinner",
  "event:v1:china:wang-help-note",
  "event:v1:china:wang-help-note-reply",
  "phone-study-note:v1:china",
  "restaurant-dining:v1:china",
  "restaurant-split-v1:china",
  "story:v1:china:office-review",
  "wallet:v1:china",
];
function slots(destination: LifeDestination) {
  return [
    "walk:v1:" + destination,
    "clock:v1:" + destination,
    ...(destination === "china"
      ? [
          ...beijingKeys,
          "walk:v1:china:student-orientation",
          ...Object.keys(lifeRoles).map(
            (role) => "event:v1:china:" + role + ":beihai-weekend-walk",
          ),
        ]
      : []),
    // Commit the character last, so the new profile is not offered before its progress.
    "character:v1:" + destination,
  ].map((id) => prefix + id);
}

function decode(text: string, destination: LifeDestination) {
  if (new TextEncoder().encode(text).length > maxBackupBytes)
    throw Error("size");
  const doc = JSON.parse(text);
  if (
    doc?.format !== "lingotrip-life-v1" ||
    doc.destination !== destination ||
    !doc.records ||
    typeof doc.records !== "object" ||
    Array.isArray(doc.records)
  )
    throw Error("format");
  const keys = slots(destination);
  const rows = new Map<string, string>();
  for (const [key, value] of Object.entries(doc.records)) {
    if (!keys.includes(key) || typeof value !== "string") throw Error("scope");
    const record = JSON.parse(value);
    if (!record || typeof record !== "object" || Array.isArray(record))
      throw Error("record");
    rows.set(key, value);
  }
  const io = {
    getItem: (k: string) => rows.get(k) ?? null,
    setItem: () => {
      throw Error("read only");
    },
  };
  const profile = loadLifeCharacter(destination, io);
  if (profile.state !== "saved") throw Error("character");
  const role = profile.value.character.role;
  const mixed = resolveLifeFeatures(
    destination,
    role,
    true,
    "",
  ).mixedFoodPreview;
  const scope = {
    destination,
    world: destination === "china" ? "market" : "london-tube",
  };
  if (
    openLifeWalk(destination, "", io, false, mixed).readOnly ||
    openLifeWalk(destination, "", io, true, mixed).readOnly
  )
    throw Error("position");
  for (const entry of [
    loadLifeClock(scope, io),
    ...(destination === "china" ? [loadLifeWallet(scope, io)] : []),
  ])
    if (entry.state !== "saved" && entry.state !== "empty")
      throw Error("progress");
  return { keys, rows };
}

export function exportLife(destination: LifeDestination, storage: Store) {
  const records = Object.fromEntries(
    slots(destination)
      .map((key) => [key, storage.getItem(key)])
      .filter(([, value]) => value !== null),
  );
  const text = JSON.stringify({
    format: "lingotrip-life-v1",
    destination,
    records,
  });
  decode(text, destination);
  return text;
}

export async function importLife(
  text: string,
  destination: LifeDestination,
  storage: Store,
  locks: Pick<LockManager, "request"> | undefined,
) {
  if (!locks) throw Error("locks");
  const { keys, rows } = decode(text, destination);
  return locks.request(lifeCharacterStorageKey(destination), () => {
    if (keys.some((k) => storage.getItem(k) !== null))
      return "occupied" as const;
    const written: string[] = [];
    try {
      for (const key of keys) {
        const value = rows.get(key);
        if (value === undefined) continue;
        if (storage.getItem(key) !== null) throw Error("changed");
        storage.setItem(key, value);
        written.push(key);
      }
      return "restored" as const;
    } catch (error) {
      for (const key of written.reverse())
        if (storage.getItem(key) === rows.get(key)) storage.removeItem(key);
      throw error;
    }
  });
}

// A newer schema is not corruption. Keep those records intact for a compatible client.
export async function archiveUnreadableProfile(
  destination: LifeDestination,
  expected: string,
  storage: Store,
  locks: Pick<LockManager, "request"> | undefined,
) {
  if (!locks) return false;
  const key = lifeCharacterStorageKey(destination);
  return locks.request(key, () => {
    if (
      storage.getItem(key) !== expected ||
      loadLifeCharacter(destination, storage).state !== "invalid"
    )
      return false;
    try {
      const row = JSON.parse(expected);
      if (row?.version !== undefined && row.version !== 1) return false;
    } catch {
      /* malformed JSON */
    }
    const backup =
      "lingotrip:recovery:" + destination + ":" + crypto.randomUUID();
    storage.setItem(backup, expected);
    if (
      storage.getItem(backup) !== expected ||
      storage.getItem(key) !== expected
    )
      return false;
    storage.removeItem(key);
    return true;
  });
}

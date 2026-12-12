import type { LifeDestination } from "../../../packages/core/life-character.ts";
import { loadLifeCharacter } from "./life-character-save.ts";

export const travelEntryHref = "/?mode=travel";
const destinationKey = "lingotrip:life:last-destination:v1";
type StorageIO = Pick<Storage, "getItem" | "setItem">;
export type LifeEntry =
  | { view: "travel" }
  | {
      view: "walk" | "create";
      destination: LifeDestination;
      standard: boolean;
    };

function destinationOf(value: unknown): LifeDestination | undefined {
  return value === "china" || value === "uk" ? value : undefined;
}

/** Preserve explicit legacy URLs; only the public landing route changes. */
export function resolveLifeEntry(
  pathname: string,
  search: string,
  storage: StorageIO,
): LifeEntry {
  const query = new URLSearchParams(search);
  const mode = query.get("mode");
  if (mode === "travel") return { view: "travel" };
  const explicit = query.get("life");
  const requested = destinationOf(query.get("destination"));
  const standard =
    pathname === "/" &&
    (mode === "life" ||
      [...query.keys()].every(
        (key) =>
          key === "destination" ||
          /^(?:utm_[a-z0-9_]+|fbclid|gclid|msclkid|ttclid|gbraid|wbraid)$/i.test(
            key,
          ),
      ));
  if (explicit === "walk" || explicit === "create")
    return { view: explicit, destination: requested ?? "china", standard };
  if (!standard) return { view: "travel" };

  let preferred: LifeDestination | undefined;
  try {
    preferred = destinationOf(storage.getItem(destinationKey));
  } catch {
    // Private storage must not prevent opening either mode.
  }
  const saved = (destination: LifeDestination) =>
    loadLifeCharacter(destination, storage).state === "saved";
  const destination =
    requested ?? preferred ?? (saved("china") || !saved("uk") ? "china" : "uk");
  return {
    view: saved(destination) ? "walk" : "create",
    destination,
    standard: true,
  };
}

export function rememberLifeDestination(
  destination: LifeDestination,
  storage: StorageIO,
) {
  if (loadLifeCharacter(destination, storage).state !== "saved") return;
  try {
    if (storage.getItem(destinationKey) !== destination)
      storage.setItem(destinationKey, destination);
  } catch {
    // Optional navigation preference, never a progress migration.
  }
}

export function lifeEntryHref(
  destination: LifeDestination,
  view: "walk" | "create",
  standard: boolean,
) {
  return `/?${standard ? "mode=life&" : ""}life=${view}&destination=${destination}`;
}

export function lifeEntryCapability(
  query: URLSearchParams,
  key: "life-clock" | "life-story",
  standard: boolean,
) {
  const setting = query.get(key);
  return setting === null ? standard : setting === "preview";
}

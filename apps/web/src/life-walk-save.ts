import { worldById } from "../../../packages/core/content.ts";
import { experienceOwnsWorld } from "../../../packages/core/experiences.ts";
import {
  lifeDestinations,
  type LifeDestination,
} from "../../../packages/core/life-character.ts";
import { browserSavePosition } from "./save.ts";
import { designMarketFloor, usesMarketFloor } from "./market-floor-plan.ts";
import { recoverMarketPosition } from "./market-navigation.ts";
import type { Point } from "../../../packages/core/world.ts";

export type LifeWalk = { world: string; position: Point };
const key = (destination: LifeDestination) =>
  `lingotrip:life:walk:v1:${destination}`;
type StorageIO = Pick<Storage, "getItem" | "setItem">;

function readPoint(
  input: unknown,
  destination: LifeDestination,
  search: string,
): LifeWalk | undefined {
  if (input === null || typeof input !== "object") return;
  const row = input as { world?: unknown; position?: Point };
  if (
    typeof row.world !== "string" ||
    !row.position ||
    typeof row.position !== "object" ||
    !Number.isFinite(row.position.x) ||
    !Number.isFinite(row.position.y)
  )
    return;
  const world = worldById.get(row.world);
  if (
    !world ||
    !experienceOwnsWorld(lifeDestinations[destination].experience, world.id)
  )
    return;
  if (usesMarketFloor(world.id, search)) {
    const floor = designMarketFloor(world, search);
    const p = row.position;
    if (p.x < 0 || p.y < 0 || p.x >= floor.width || p.y >= floor.height) return;
    return { world: world.id, position: recoverMarketPosition(floor, p) };
  }
  const position = browserSavePosition(world, row.position, search);
  return position ? { world: world.id, position } : undefined;
}

export function openLifeWalk(
  destination: LifeDestination,
  search: string,
  storage: StorageIO,
): {
  saved?: LifeWalk;
  readOnly: boolean;
} {
  try {
    const raw = storage.getItem(key(destination));
    if (raw === null) return { readOnly: false };
    const row = JSON.parse(raw);
    const saved =
      row?.version === 1 ? readPoint(row.walk, destination, search) : undefined;
    return saved ? { saved, readOnly: false } : { readOnly: true };
  } catch {
    return { readOnly: true };
  }
}

export function persistLifeWalk(
  walk: LifeWalk,
  destination: LifeDestination,
  search: string,
  storage: StorageIO,
): boolean {
  if (openLifeWalk(destination, search, storage).readOnly) return false;
  const safe = readPoint(walk, destination, search);
  if (!safe) return false;
  try {
    storage.setItem(
      key(destination),
      JSON.stringify({ version: 1, walk: safe }),
    );
    return true;
  } catch {
    return false;
  }
}

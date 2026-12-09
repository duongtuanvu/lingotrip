import {
  canStand,
  type Point,
  type World,
} from "../../../packages/core/world.ts";
import { marketFloor } from "./market-floor-plan.ts";
import { recoverMarketPosition } from "./market-navigation.ts";

const key = "lingotrip:preview:beijing:market-floor-position:v1";
type Store = Pick<Storage, "getItem" | "setItem">;

// This record is a local presentation coordinate only. It never replaces
// player identity, progress, or the shared 15 × 12 market profile position.
export function marketFloorPosition(world: World, storage?: Store) {
  if (
    world.id !== "market" ||
    !world.navigation ||
    world.width !== marketFloor.width ||
    world.height !== marketFloor.height
  )
    throw new Error("Position store requires the versioned market floor");

  let current = { ...world.spawn };
  try {
    const raw: unknown = JSON.parse(storage?.getItem(key) ?? "null");
    if (
      raw &&
      typeof raw === "object" &&
      "version" in raw &&
      raw.version === 1
    ) {
      const p = "position" in raw ? raw.position : null;
      if (
        p &&
        typeof p === "object" &&
        "x" in p &&
        typeof p.x === "number" &&
        Number.isFinite(p.x) &&
        "y" in p &&
        typeof p.y === "number" &&
        Number.isFinite(p.y) &&
        p.x >= 0 &&
        p.x <= world.width &&
        p.y >= 0 &&
        p.y <= world.height
      )
        current = recoverMarketPosition(world, { x: p.x, y: p.y });
    }
  } catch {
    // Optional local storage should never stop an adventure.
  }

  return {
    load: (): Point => ({ ...current }),
    move(next: Point): boolean {
      if (!canStand(world, next)) return false;
      if (current.x === next.x && current.y === next.y) return true;
      current = { x: next.x, y: next.y };
      try {
        storage?.setItem(
          key,
          JSON.stringify({ version: 1, position: current }),
        );
      } catch {
        // Continue the active session with the position held in memory.
      }
      return true;
    },
  };
}

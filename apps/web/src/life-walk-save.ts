import { lifeBistro } from "../../../packages/core/life-bistro-world.ts";
import { lifeBistroInterior } from "./life-bistro-interior.ts";
import { lifeCafe } from "../../../packages/core/life-cafe-world.ts";
import { lifeCafeInterior } from "./life-cafe-interior.ts";
import { hutongLane, usesLayeredHutong } from "./hutong-lane.ts";
import { lifeFactory } from "../../../packages/core/life-factory-world.ts";
import { factoryLayout } from "./life-factory-layout.ts";
import { lifeOffice } from "../../../packages/core/life-office-world.ts";
import { officeLayout } from "./life-office-layout.ts";
import { lifeHome, lifeWorldById } from "../../../packages/core/life-worlds.ts";
import type { LifeDestination } from "../../../packages/core/life-character.ts";
import { lifeApartmentLayout } from "./life-apartment.ts";
import { dongchengStreet, usesLayeredDongcheng } from "./dongcheng-street.ts";
import { browserSavePosition } from "./save.ts";
import { designMarketFloor, usesMarketFloor } from "./market-floor-plan.ts";
import { recoverMarketPosition } from "./market-navigation.ts";
import type { Point, World } from "../../../packages/core/world.ts";

export type LifeWalk = { world: string; position: Point };
const key = (destination: LifeDestination, orientation: boolean) =>
  `lingotrip:life:walk:v1:${destination}${orientation ? ":student-orientation" : ""}`;
type StorageIO = Pick<Storage, "getItem" | "setItem">;
const lifeStreetLayouts = new WeakMap<World, World>();
function lifeStreetLayout(world: World) {
  let layout = lifeStreetLayouts.get(world);
  if (!layout) {
    layout = dongchengStreet(world, true);
    lifeStreetLayouts.set(world, layout);
  }
  return layout;
}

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
  const world = lifeWorldById(destination, row.world);
  if (!world) return;
  const cafePreview =
    destination === "china" &&
    new URLSearchParams(search).get("life-cafe") === "preview";
  const bistroPreview =
    destination === "china" &&
    new URLSearchParams(search).get("life-bistro") === "preview";
  if (world.id === lifeCafe.world || world.id === lifeBistro.world) {
    const cafe = world.id === lifeCafe.world;
    const venue = cafe ? lifeCafe : lifeBistro;
    if (
      !(cafe ? cafePreview : bistroPreview) ||
      !usesLayeredHutong(venue.street, search)
    ) {
      const street = lifeWorldById("china", venue.street);
      if (!street) return;
      const position = usesLayeredHutong(street.id, search)
        ? recoverMarketPosition(
            hutongLane(street, cafePreview, bistroPreview),
            venue.doorstep,
          )
        : street.spawn;
      return { world: street.id, position };
    }
    const p = row.position;
    if (p.x < 0 || p.y < 0 || p.x >= world.width || p.y >= world.height) return;
    return {
      world: world.id,
      position: recoverMarketPosition(
        cafe ? lifeCafeInterior(world) : lifeBistroInterior(world),
        p,
      ),
    };
  }
  if ((cafePreview || bistroPreview) && usesLayeredHutong(world.id, search)) {
    const p = row.position;
    if (p.x < 0 || p.y < 0 || p.x >= world.width || p.y >= world.height) return;
    return {
      world: world.id,
      position: recoverMarketPosition(
        hutongLane(world, cafePreview, bistroPreview),
        p,
      ),
    };
  }
  if (
    world.id === lifeHome.world ||
    world.id === lifeOffice.world ||
    world.id === lifeFactory.world ||
    (destination === "china" && usesLayeredDongcheng(world.id, search))
  ) {
    const p = row.position;
    if (p.x < 0 || p.y < 0 || p.x >= world.width || p.y >= world.height) return;
    const layout =
      world.id === lifeHome.world
        ? lifeApartmentLayout(world)
        : world.id === lifeOffice.world
          ? officeLayout(world)
          : world.id === lifeFactory.world
            ? factoryLayout(world)
            : lifeStreetLayout(world);
    return { world: world.id, position: recoverMarketPosition(layout, p) };
  }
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
  orientation = false,
): {
  saved?: LifeWalk;
  readOnly: boolean;
} {
  try {
    const raw = storage.getItem(key(destination, orientation));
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
  orientation = false,
): boolean {
  if (openLifeWalk(destination, search, storage, orientation).readOnly)
    return false;
  const safe = readPoint(walk, destination, search);
  if (!safe) return false;
  try {
    storage.setItem(
      key(destination, orientation),
      JSON.stringify({ version: 1, walk: safe }),
    );
    return true;
  } catch {
    return false;
  }
}

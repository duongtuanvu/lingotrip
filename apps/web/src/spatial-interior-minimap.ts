import { hotelGuestRoom } from "./hotel-guest-room.ts";
import { hotelInterior, usesLayeredHotel } from "./hotel-interior.ts";
import { stationPlatform, usesLayeredStation } from "./station-platform.ts";
import {
  stationTrainIds,
  stationTrainVestibule,
  withStationTrainBoarding,
} from "./station-train-vestibule.ts";
import type {
  Entity,
  NavigationRect,
  Point,
  World,
} from "../../../packages/core/world.ts";

type Marker = Readonly<Pick<Entity, "id" | "x" | "y">>;
type SpatialInteriorMiniMapModel = Readonly<{
  id: string;
  width: number;
  height: number;
  walkable: readonly NavigationRect[];
  footprints: readonly { id: string; bounds: NavigationRect }[];
  portals: readonly Marker[];
  npcs: readonly Marker[];
  objective?: Marker;
}>;

const marker = ({ id, x, y }: Entity): Marker => ({ id, x, y });
const noDynamic: readonly Entity[] = [];

/** Only select migrated layouts; the caller keeps its legacy fallback. */
export function selectSpatialInteriorMiniMapWorld(
  world: World,
  search: string,
) {
  if (world.id === "hotel-guest-room") return hotelGuestRoom(world);
  if (usesLayeredHotel(world.id, search)) return hotelInterior(world);
  if (world.id === stationTrainIds.room) return stationTrainVestibule(world);
  if (usesLayeredStation(world.id, search))
    return withStationTrainBoarding(stationPlatform(world));
}

/** Top-down geometry for exactly the selected renderer's world. */
export function spatialInteriorMiniMapModel(
  world: World,
  objective?: string,
  visibleDynamic: readonly Entity[] = noDynamic,
): SpatialInteriorMiniMapModel | undefined {
  const navigation = world.navigation;
  if (!navigation?.walkable.length) return;
  const visible = new Map<string, Entity>();
  for (const entity of world.entities) visible.set(entity.id, entity);
  for (const entity of visibleDynamic) {
    // The caller supplies only visible runtime targets. Static IDs take precedence.
    if (!visible.has(entity.id)) visible.set(entity.id, entity);
  }
  const goal = objective ? visible.get(objective) : undefined;
  return {
    id: world.id,
    width: world.width,
    height: world.height,
    walkable: navigation.walkable,
    footprints: Object.entries(navigation.footprints).map(([id, bounds]) => ({
      id,
      bounds,
    })),
    portals: world.entities
      .filter((item) => item.kind === "portal" && !!item.target)
      .map(marker),
    npcs: [...visible.values()]
      .filter((item) => item.kind === "npc" && !!item.label)
      .map(marker),
    ...(goal?.label ? { objective: marker(goal) } : {}),
  };
}

export const spatialInteriorMarkerTransform = ({ x, y }: Point) =>
  `translate(${x.toFixed(3)} ${y.toFixed(3)})`;

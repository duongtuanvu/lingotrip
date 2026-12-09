import layout from "../../../content/worlds/beijing/market-navigation.json" with { type: "json" };
import {
  canStand,
  distance,
  route,
  type NavigationRect,
  type Point,
  type World,
} from "../../../packages/core/world.ts";

export function marketNavigation(base: World): World {
  if (base.id !== "market") return base;
  return spatialNavigation(base, layout.walkable, layout.footprints);
}

export function spatialNavigation(
  base: World,
  walkable: readonly NavigationRect[],
  sizes: Record<string, { halfX: number; halfY: number }>,
): World {
  const footprints: Record<string, NavigationRect> = Object.create(null);
  for (const [id, size] of Object.entries(sizes)) {
    const item = base.entities.find((entity) => entity.id === id);
    if (!item) throw new Error("Navigation footprint has no entity: " + id);
    footprints[id] = {
      left: item.x - size.halfX,
      top: item.y - size.halfY,
      right: item.x + size.halfX,
      bottom: item.y + size.halfY,
    };
  }
  const world = {
    ...base,
    navigation: {
      walkable,
      footprints,
      approaches: Object.create(null) as Record<string, Point>,
    },
  };
  for (const entity of base.entities) {
    if (!entity.label) continue;
    const offsets = [
      { x: 0, y: 0.95 },
      { x: 0.95, y: 0 },
      { x: -0.95, y: 0 },
      { x: 0, y: -0.95 },
      { x: 0.65, y: 0.65 },
      { x: -0.65, y: 0.65 },
      { x: 0.65, y: -0.65 },
      { x: -0.65, y: -0.65 },
    ];
    for (const offset of offsets) {
      const at = { x: entity.x + offset.x, y: entity.y + offset.y };
      if (!canStand(world, at)) continue;
      const last = route(world, world.spawn, at, 0.11).at(-1) ?? world.spawn;
      if (distance(last, at) > 0.12) continue;
      world.navigation.approaches[entity.id] = at;
      break;
    }
  }
  return world;
}

/** Restore old saves at the closest position that is still connected to the entrance. */
export function recoverMarketPosition(world: World, point: Point): Point {
  if (!world.navigation || canStand(world, point)) return point;
  const candidates: Point[] = [];
  for (let y = 0.25; y < world.height; y += 0.5)
    for (let x = 0.25; x < world.width; x += 0.5) {
      const at = { x, y };
      if (canStand(world, at)) candidates.push(at);
    }
  candidates.sort((a, b) => distance(a, point) - distance(b, point));
  for (const at of candidates) {
    const stop = route(world, world.spawn, at, 0.1).at(-1) ?? world.spawn;
    if (distance(stop, at) <= 0.12) return at;
  }
  return { ...world.spawn };
}

/** Project legacy event anchors onto the authored layered layout. The event
 * engine keeps its original journal positions; only runtime actor placement
 * is adapted, including replay after a reload. */
export function layeredMarketEventPoint(id: string, at: Point): Point {
  if (id === "dyn:market-dropped-slip" && at.x === 9.25 && at.y === 6.25)
    return { x: 9.25, y: 7.25 };
  if (id === "dyn:market-label-parcel" && at.x === 4.75 && at.y === 10.75)
    return { x: 3.75, y: 10.75 };
  if (at.x === 11.75 && at.y === 10.75) {
    if (id === "dyn:market-label-parcel") return { x: 11.25, y: 11.25 };
    if (id === "dyn:restock-sample-basket") return { x: 11.25, y: 10.75 };
  }
  return at;
}

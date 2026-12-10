import {
  lifeFactory,
  lifeFactoryWorld,
} from "../../../packages/core/life-factory-world.ts";
import {
  canStand,
  distance,
  type NavigationRect,
  type Point,
  type World,
} from "../../../packages/core/world.ts";

export const factoryStreetArrivalPoint = { x: 2.9, y: 12.95 } as const;
export const factoryStreetRestPoint = { x: 3.72, y: 12.48 } as const;
export const factoryStreetRestApproach = { x: 3.72, y: 13.03 } as const;

const footprintHalf = 0.24;
const supervisor = lifeFactoryWorld.entities.find(
  ({ id, kind }) => id === lifeFactory.supervisor && kind === "npc",
);

/**
 * Add, translate or remove the single scene-local copy of the authored actor.
 * Travel's Dongcheng has no facility portal; neither it nor the base scene is
 * modified. A rejected pose keeps the prior geometry (no invisible NPC).
 */
export function positionFactoryStreetSupervisor(
  base: World,
  point?: Point,
): World {
  const id = lifeFactory.supervisor;
  if (
    base.id !== lifeFactory.street ||
    !base.navigation ||
    !supervisor ||
    !base.entities.some(
      (entity) =>
        entity.id === lifeFactory.door &&
        entity.kind === "portal" &&
        entity.target === lifeFactory.world,
    )
  )
    return base;

  const current = base.entities.find((entity) => entity.id === id);
  const footprints = Object.assign(
    Object.create(Object.getPrototypeOf(base.navigation.footprints)) as Record<
      string,
      NavigationRect
    >,
    base.navigation.footprints,
  );
  const approaches = { ...base.navigation.approaches };
  delete footprints[id];
  delete approaches[id];
  const clear: World = {
    ...base,
    entities: base.entities.filter((entity) => entity.id !== id),
    navigation: { ...base.navigation, footprints, approaches },
  };
  if (!point) return current ? clear : base;
  if (
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y) ||
    !canStand(clear, point)
  )
    return base;
  footprints[id] = {
    left: point.x - footprintHalf,
    right: point.x + footprintHalf,
    top: point.y - footprintHalf,
    bottom: point.y + footprintHalf,
  };
  if (distance(point, factoryStreetRestPoint) < 0.001)
    approaches[id] = { ...factoryStreetRestApproach };
  return {
    ...clear,
    entities: [...clear.entities, { ...supervisor, ...point }],
  };
}

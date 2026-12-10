import { lifeFactory } from "../../../packages/core/life-factory-world.ts";
import {
  distance,
  type Point,
  type World,
} from "../../../packages/core/world.ts";

export const factoryLunchPoint: Point = { x: 5.6, y: 2.9 };
const lunchApproach: Point = { x: 5, y: 2.9 };

/** Move the existing identity and its solid footprint in the scene-local world. */
export function positionFactorySupervisor(base: World, point: Point) {
  const id = lifeFactory.supervisor;
  const original = base.entities.find((entity) => entity.id === id);
  if (base.id !== lifeFactory.world || !original || !base.navigation)
    return base;
  const dx = point.x - original.x;
  const dy = point.y - original.y;
  const footprint = base.navigation.footprints[id];
  const footprints = { ...base.navigation.footprints };
  if (footprint)
    footprints[id] = {
      left: footprint.left + dx,
      right: footprint.right + dx,
      top: footprint.top + dy,
      bottom: footprint.bottom + dy,
    };
  const approaches = { ...base.navigation.approaches };
  if (distance(point, factoryLunchPoint) < 0.001)
    approaches[id] = lunchApproach;
  else if (distance(point, original) >= 0.001) delete approaches[id];
  return {
    ...base,
    entities: base.entities.map((entity) =>
      entity.id === id ? { ...entity, ...point } : entity,
    ),
    navigation: { ...base.navigation, footprints, approaches },
  };
}

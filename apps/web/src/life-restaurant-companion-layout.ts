import {
  canStand,
  distance,
  route,
  type NavigationRect,
  type Point,
  type World,
} from "../../../packages/core/world.ts";
import { restaurantFurniture } from "./restaurant-furniture.ts";
import { restaurantArrival } from "./restaurant-interior.ts";
import { pilotSeatApproach, pilotSeatIds } from "./restaurant-seat.ts";

/** The back of the existing chair art sits on its +Y edge, away from table 1. */
export const lifeRestaurantCompanionSeat = Object.freeze({
  id: "life-restaurant-companion-seat",
  tableId: "table1",
  playerSeatId: "restaurant-seat-1",
  artId: "restaurant-seat-1",
  point: Object.freeze({ x: 3.2, y: 5.9 }),
  approach: Object.freeze({ x: 3.99, y: 6.02 }),
  facing: Object.freeze({ x: 0, y: -1 }),
});

const overlaps = (a: NavigationRect, b: NavigationRect) =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

function reaches(world: World, from: Point, to: Point) {
  return (
    canStand(world, from) &&
    canStand(world, to) &&
    distance(route(world, from, to, 0.11).at(-1) ?? from, to) <= 0.12
  );
}

/**
 * Add the reserved chair to a layered restaurant, never an NPC. The caller
 * applies it only for a Life visit that actually has the companion reservation.
 * Unknown/colliding geometry fails closed so the existing restaurant stays usable.
 */
export function withLifeRestaurantCompanionSeat(
  world: World,
): World | undefined {
  const seat = lifeRestaurantCompanionSeat;
  const navigation = world.navigation;
  const furniture = restaurantFurniture.size(seat.artId);
  const arrival = restaurantArrival("hutong", "dine", "restaurant", "");
  if (
    world.id !== "restaurant" ||
    !navigation ||
    !furniture ||
    !arrival ||
    !navigation.footprints[seat.tableId] ||
    !world.entities.some((entity) => entity.id === seat.tableId) ||
    world.entities.some((entity) => entity.id === seat.id) ||
    Object.hasOwn(navigation.footprints, seat.id) ||
    Object.hasOwn(navigation.approaches, seat.id)
  )
    return;

  const { x, y } = seat.point;
  const footprint = {
    left: x - furniture.halfX,
    right: x + furniture.halfX,
    top: y - furniture.halfY,
    bottom: y + furniture.halfY,
  };
  if (
    Object.values(navigation.footprints).some((r) => overlaps(footprint, r)) ||
    ![
      seat.point,
      { x: footprint.left, y: footprint.top },
      { x: footprint.right, y: footprint.top },
      { x: footprint.left, y: footprint.bottom },
      { x: footprint.right, y: footprint.bottom },
    ].every(({ x, y }) =>
      navigation.walkable.some(
        (area) =>
          x >= area.left &&
          x <= area.right &&
          y >= area.top &&
          y <= area.bottom,
      ),
    )
  )
    return;

  const layout: World = {
    ...world,
    entities: [
      ...world.entities,
      { id: seat.id, kind: "building", ...seat.point },
    ],
    navigation: {
      walkable: navigation.walkable,
      footprints: { ...navigation.footprints, [seat.id]: footprint },
      approaches: { ...navigation.approaches, [seat.id]: seat.approach },
    },
  };
  const exit = navigation.approaches["leave-food"];
  if (
    !exit ||
    !canStand(layout, world.spawn) ||
    !Object.values(layout.navigation!.approaches).every((point) =>
      reaches(layout, arrival, point),
    ) ||
    !reaches(layout, seat.approach, exit) ||
    !pilotSeatIds.every((id) => {
      const original = pilotSeatApproach(world, id);
      const updated = pilotSeatApproach(layout, id);
      return (
        !!original &&
        !!updated &&
        distance(original, updated) < 0.0001 &&
        reaches(layout, arrival, original) &&
        reaches(layout, original, exit)
      );
    })
  )
    return;
  return layout;
}

import {
  canStand,
  distance,
  route,
  type Point,
  type World,
} from "../../../packages/core/world.ts";

export const pilotSeatIds = ["restaurant-seat-1", "restaurant-seat-2"] as const;
export type PilotSeatId = (typeof pilotSeatIds)[number];
export function isPilotSeat(id: string): id is PilotSeatId {
  return id === pilotSeatIds[0] || id === pilotSeatIds[1];
}

// The collision fixture never moves; the reserved point is in the aisle.
export function pilotSeatApproach(
  world: World,
  id: PilotSeatId,
): Point | undefined {
  const seat = world.entities.find((entity) => entity.id === id);
  if (!seat) return;
  for (const dx of [-0.79, 0.79]) {
    const at = { x: seat.x + dx, y: seat.y - 0.11 };
    if (
      canStand(world, at) &&
      distance(route(world, world.spawn, at, 0.11).at(-1) ?? world.spawn, at) <=
        0.17
    )
      return at;
  }
}

export const seatedRenderPoint = (chair: Point): Point => ({
  x: chair.x,
  y: chair.y + 0.33,
});

export const seatTransitionMs = 280;

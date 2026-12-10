import { canStand, route, type Point } from "../../packages/core/world.ts";
import { roomGeometry, type Room } from "./rooms.ts";

const CELL = 0.5;

const roomCache = new WeakMap<Room, ReturnType<typeof roomPlan>>();

function roomPlan(room: Room) {
  const world = roomGeometry(room);
  const walkable: Point[] = [];
  for (let y = 0; y < room.height; y += CELL) {
    for (let x = 0; x < room.width; x += CELL) {
      if (canStand(world, { x: x + CELL / 2, y: y + CELL / 2 }))
        walkable.push({ x, y });
    }
  }
  return { world, walkable };
}

export function buildMinimap(room: Room, player: Point) {
  let plan = roomCache.get(room);
  if (!plan) {
    plan = roomPlan(room);
    roomCache.set(room, plan);
  }
  const { world, walkable } = plan;
  const exits = room.props.flatMap((prop) => {
    if (!prop.exit) return [];
    const approach = prop.approach;
    const last = route(world, player, approach).at(-1) ?? player;
    if (
      !canStand(world, approach) ||
      Math.hypot(last.x - approach.x, last.y - approach.y) >= 0.17
    )
      return [];
    return [{ id: prop.id, label: prop.label, to: prop.exit, approach }];
  });
  return {
    cell: CELL,
    width: room.width,
    height: room.height,
    walkable,
    exits,
  };
}

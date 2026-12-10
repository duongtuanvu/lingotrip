import { lifeHome } from "./life-worlds.ts";
import {
  canStand,
  distance,
  route,
  type NavigationRect,
  type Point,
  type World,
} from "./world.ts";

export const lifeHomeDecorSlots = Object.freeze({
  "kitchen-edge": Object.freeze({ label: "Góc bếp phía ngoài", x: 8, y: 2.55 }),
  "kitchen-wall": Object.freeze({ label: "Ven tường bếp", x: 7.8, y: 1.75 }),
} as const);
export type LifeHomeDecorSlot = keyof typeof lifeHomeDecorSlots;
export const lifeHomePlant = Object.freeze({
  id: "life-home-decor-plant",
  label: "Chậu cây nhỏ",
  halfX: 0.29,
  halfY: 0.23,
});
type Proposal = Readonly<{
  point: Point;
  footprint: NavigationRect;
  world: World;
}>;
type Scope = Readonly<{ mode: unknown; destination: unknown; world: unknown }>;

function footprintAt({ x, y }: Point): NavigationRect {
  return {
    left: x - lifeHomePlant.halfX,
    right: x + lifeHomePlant.halfX,
    top: y - lifeHomePlant.halfY,
    bottom: y + lifeHomePlant.halfY,
  };
}

function pointsIn(rect: NavigationRect, center: Point) {
  return [
    center,
    { x: rect.left, y: rect.top },
    { x: rect.left, y: rect.bottom },
    { x: rect.right, y: rect.top },
    { x: rect.right, y: rect.bottom },
  ];
}

/** Pure furniture preview. Does not add ownership, move other fixtures, or write save state. */
export function previewHomePlant(
  scope: Scope,
  base: World,
  slot: unknown,
): Proposal | undefined {
  if (
    scope.mode !== "life" ||
    scope.destination !== "china" ||
    scope.world !== lifeHome.world ||
    base.id !== lifeHome.world ||
    !base.navigation ||
    typeof slot !== "string" ||
    !Object.hasOwn(lifeHomeDecorSlots, slot) ||
    base.entities.some((entity) => entity.id === lifeHomePlant.id)
  )
    return;
  const anchor = lifeHomeDecorSlots[slot as keyof typeof lifeHomeDecorSlots];
  const point = { x: anchor.x, y: anchor.y };
  const footprint = footprintAt(point);
  const occupied = Object.values(base.navigation.footprints).some(
    (r) =>
      r.left < footprint.right &&
      r.right > footprint.left &&
      r.top < footprint.bottom &&
      r.bottom > footprint.top,
  );
  if (occupied || !pointsIn(footprint, point).every((p) => canStand(base, p)))
    return;
  const world: World = {
    ...base,
    entities: [
      ...base.entities,
      {
        id: lifeHomePlant.id,
        label: lifeHomePlant.label,
        kind: "object",
        ...point,
      },
    ],
    navigation: {
      ...base.navigation,
      footprints: {
        ...base.navigation.footprints,
        [lifeHomePlant.id]: footprint,
      },
    },
  };
  if (
    !canStand(world, world.spawn) ||
    Object.values(world.navigation!.approaches).some(
      (at) =>
        !canStand(world, at) ||
        distance(
          route(world, world.spawn, at, 0.11).at(-1) ?? world.spawn,
          at,
        ) > 0.15,
    )
  )
    return;
  return { point, footprint, world };
}

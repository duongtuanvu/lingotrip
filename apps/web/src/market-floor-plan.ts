import { useCartoonArt } from "./visual-defaults.ts";
import type {
  Entity,
  NavigationRect,
  Point,
  World,
} from "../../../packages/core/world.ts";
import { spatialNavigation } from "./market-navigation.ts";
import {
  marketCounterAttendants,
  marketCounterFootprint,
  marketCounterIds,
  marketReplacedDisplays,
  marketStaffedStallPositions,
  marketSunCustomerPoint,
  marketSouthCustomerPoints,
} from "./market-staffed-stalls.ts";

/** World-space geometry for the expanded market preview. */
export const marketFloor = Object.freeze({
  width: 22,
  height: 17,
  entry: { x: 2.75, y: 9.75 },
  mainAisle: { left: 1.5, top: 8.75, right: 20.5, bottom: 11.75 },
  northAisle: { left: 3.5, top: 3.25, right: 19, bottom: 5.75 },
  westLink: { left: 2.75, top: 4.5, right: 5.25, bottom: 10.75 },
  eastLink: { left: 17.75, top: 4.5, right: 20.25, bottom: 10.75 },
  service: { left: 12.25, top: 12.75, right: 20.25, bottom: 15.75 },
  neighborhoodEdge: { left: 0, top: 0, right: 22, bottom: 2 },
} satisfies Record<string, number | Point | NavigationRect>);

const placements = {
  produce1: { x: 6.75, y: 7.25 },
  produce2: { x: 15.25, y: 7.25 },
  sun: { x: 8.3, y: 7.15 },
  "produce-sign": { x: 4.85, y: 8.35 },
  "back-hutong": { x: 1.75, y: 9.75 },
  "fruit-crate": { x: 6.75, y: 8.25 },
  "vegetable-crate": { x: 11.75, y: 8.25 },
  "greens-shelf": { x: 15.25, y: 8.25 },
  "dry-goods": { x: 7.75, y: 2.75 },
  aromatics: { x: 12.75, y: 2.75 },
  "flour-and-corn": { x: 17.25, y: 2.75 },
  "seasonal-fruit": { x: 5.75, y: 12.75 },
  "fruit-sample": { x: 8.75, y: 12.75 },
  "market-scale": { x: 13.75, y: 12.75 },
  "packing-station": { x: 17.25, y: 12.75 },
} satisfies Record<string, Point>;

/** Stable service props shared by navigation and presentation. */
// The loading bay is a single stock line along the outer service edge.
export const marketLoadingBay = {
  "market-storage-west": { x: 15.9, y: 15.85 },
  "market-storage-east": { x: 18.45, y: 15.85 },
  "market-delivery-cart": { x: 20.47, y: 15.85 },
} as const;
const serviceFixtures: Entity[] = [
  { id: "market-storage-west", kind: "building", x: 14.75, y: 15.75 },
  { id: "market-storage-east", kind: "building", x: 18.75, y: 15.75 },
  { id: "market-west-planter", kind: "tree", x: 2.25, y: 13.75 },
];
export const marketStreetEdge: readonly Entity[] = [
  { id: "market-north-front-west", kind: "building", x: 6.5, y: 0.92 },
  { id: "market-north-front-east", kind: "building", x: 15.75, y: 0.92 },
  ...[1.9, 4.4, 6.9, 9.4, 11.9, 14.4, 16.9, 19.4].map(
    (x, i): Entity => ({
      id: `market-north-wall-${i + 1}`,
      kind: "fence",
      x,
      y: 1.94,
    }),
  ),
];

/** The Cartoon north frontage sits on one projected line. Two shop shutters
 * replace, rather than overlap, full wall bays. Legacy decoration is unchanged. */
export const marketCartoonNorthEdge: readonly Entity[] = Array.from(
  { length: 8 },
  (_, index): Entity => ({
    id:
      index === 2
        ? "market-north-front-west"
        : index === 5
          ? "market-north-front-east"
          : `market-north-wall-${index + 1}`,
    kind: index === 2 || index === 5 ? "building" : "fence",
    x: 2.12 + index * 2.52,
    y: 1.92,
  }),
);

export const marketStreetFurnishings: readonly Entity[] = [
  { id: "market-west-planter-north", kind: "fence", x: 0.43, y: 4.9 },
  { id: "market-east-planter", kind: "fence", x: 21.55, y: 12.3 },
  { id: "market-street-bike", kind: "fence", x: 0.5, y: 12.0 },
  { id: "market-delivery-cart", kind: "fence", x: 20.45, y: 15.15 },
];

const edgeFootprints = Object.fromEntries(
  marketStreetEdge.map(({ id, kind }) => [
    id,
    kind === "building"
      ? { halfX: 1.5, halfY: 0.67 }
      : { halfX: 1.18, halfY: 0.14 },
  ]),
);

const footprints = {
  ...edgeFootprints,
  "market-west-planter-north": { halfX: 0.34, halfY: 0.28 },
  "market-east-planter": { halfX: 0.34, halfY: 0.28 },
  "market-street-bike": { halfX: 0.22, halfY: 0.48 },
  "market-delivery-cart": { halfX: 0.38, halfY: 0.42 },
  produce1: { halfX: 1.05, halfY: 0.55 },
  produce2: { halfX: 1.05, halfY: 0.55 },
  "fruit-crate": { halfX: 0.35, halfY: 0.31 },
  "vegetable-crate": { halfX: 0.35, halfY: 0.31 },
  "greens-shelf": { halfX: 0.35, halfY: 0.31 },
  "dry-goods": { halfX: 0.37, halfY: 0.32 },
  aromatics: { halfX: 0.33, halfY: 0.31 },
  "seasonal-fruit": { halfX: 0.35, halfY: 0.33 },
  "market-scale": { halfX: 0.36, halfY: 0.32 },
  "packing-station": { halfX: 0.44, halfY: 0.36 },
  "fruit-sample": { halfX: 0.34, halfY: 0.31 },
  "market-storage-west": { halfX: 1.15, halfY: 0.55 },
  "market-storage-east": { halfX: 1.15, halfY: 0.55 },
};

const playable: NavigationRect = {
  left: 1,
  top: 2.25,
  right: marketFloor.width - 1,
  bottom: marketFloor.height - 0.5,
};
const inside = ({ x, y }: Point, r: NavigationRect) =>
  x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
export function marketFloorSurface(at: Point) {
  if (
    [
      marketFloor.mainAisle,
      marketFloor.northAisle,
      marketFloor.westLink,
      marketFloor.eastLink,
    ].some((r) => inside(at, r))
  )
    return "aisle";
  if (inside(at, marketFloor.service)) return "service";
  return inside(at, playable) ? "stall" : "neighborhood";
}

const freshFixtures = [
  {
    entity: {
      id: "market-egg-tray",
      kind: "object",
      label: "Khay trứng",
      look: "market-egg-tray",
      x: 10.15,
      y: 2.75,
    },
    footprint: { halfX: 0.6, halfY: 0.28 },
  },
  {
    entity: {
      id: "market-meat-case",
      kind: "object",
      label: "Tủ thịt tươi",
      look: "market-meat-case",
      x: 15.05,
      y: 2.72,
    },
    footprint: { halfX: 0.72, halfY: 0.36 },
  },
] as const;

export function hasFreshShelves(search: string) {
  const mode = new URLSearchParams(search);
  return (
    mode.get("life") === "walk" &&
    mode.get("destination") === "china" &&
    mode.get("life-market-food") === "mixed-preview"
  );
}

export function designMarketFloor(
  base: World,
  query = globalThis.location?.search ?? "",
  mixedFood = hasFreshShelves(query),
): World {
  if (base.id !== "market") return base;
  const { width, height, entry } = marketFloor;
  const cartoon = useCartoonArt(query);
  const fresh = mixedFood ? freshFixtures : [];
  const edge = cartoon ? marketCartoonNorthEdge : marketStreetEdge;
  const sceneFootprints: Record<string, { halfX: number; halfY: number }> = {
    ...footprints,
  };
  for (const { entity, footprint } of fresh)
    sceneFootprints[entity.id] = footprint;
  if (cartoon) {
    for (const id of marketReplacedDisplays) delete sceneFootprints[id];
    for (const id of marketCounterIds)
      sceneFootprints[id] = marketCounterFootprint;
    delete sceneFootprints["market-north-wall-3"];
    delete sceneFootprints["market-north-wall-6"];
    delete sceneFootprints["market-street-bike"];
    for (const { id } of edge) {
      sceneFootprints[id] = { halfX: 1.26, halfY: 0.16 };
    }
  }
  const dressing = cartoon
    ? marketStreetFurnishings.filter(({ id }) => id !== "market-street-bike")
    : marketStreetFurnishings;
  const world = spatialNavigation(
    {
      ...base,
      width,
      height,
      spawn: { ...entry },
      tiles: Array.from({ length: width * height }, (_, i) =>
        marketFloorSurface({
          x: (i % width) + 0.5,
          y: Math.floor(i / width) + 0.5,
        }) === "neighborhood"
          ? 1
          : 2,
      ),
      entities: [
        ...base.entities
          .filter(({ id }) => !cartoon || !marketReplacedDisplays.has(id))
          .map((e) => ({
            ...e,
            ...placements[e.id as keyof typeof placements],
            ...(cartoon
              ? marketStaffedStallPositions[
                  e.id as keyof typeof marketStaffedStallPositions
                ]
              : undefined),
          })),
        ...(cartoon ? marketCounterAttendants.map((e) => ({ ...e })) : []),
        ...serviceFixtures.map((e) => ({
          ...e,
          ...(cartoon
            ? marketLoadingBay[e.id as keyof typeof marketLoadingBay]
            : {}),
        })),
        ...fresh.map(({ entity }) => ({ ...entity })),
        ...edge.map((e) => ({ ...e })),
        ...dressing.map((e) => ({
          ...e,
          ...(cartoon && e.id === "market-delivery-cart"
            ? marketLoadingBay[e.id]
            : {}),
        })),
      ],
    },
    [playable],
    sceneFootprints,
  );
  if (!cartoon || !world.navigation) return world;
  return {
    ...world,
    navigation: {
      ...world.navigation,
      approaches: {
        ...world.navigation.approaches,
        sun: { ...marketSunCustomerPoint },
        ...marketSouthCustomerPoints,
      },
    },
  };
}

export function marketRenderMode(
  world: string,
  search: string,
): "legacy" | "layered" | "floor" {
  if (world !== "market") return "legacy";
  const flags = new URLSearchParams(search);
  if (flags.get("market") === "legacy") return "legacy";
  if (flags.get("layered") === "market")
    return flags.get("marketLayout") === "polish" ? "floor" : "layered";
  // The historical partial preview flag never enabled the spatial renderer.
  return flags.has("marketLayout") ? "legacy" : "floor";
}
export function usesMarketFloor(world: string, search: string) {
  return marketRenderMode(world, search) === "floor";
}

const eventAnchors = {
  "dyn:market-dropped-slip": { x: 9.25, y: 10.75 },
  "dyn:market-tasting-card": { x: 9.75, y: 11.75 },
  "dyn:market-label-parcel": { x: 4.25, y: 6.75 },
  "dyn:restock-sample-basket": { x: 10.25, y: 12.25 },
  "dyn:sample-invitation": { x: 8.25, y: 11.75 },
  "dyn:market-weight-check-card": { x: 14.75, y: 12.25 },
  "dyn:market-unit-price-sign": { x: 7.75, y: 9.25 },
  "dyn:market-quantity-sign": { x: 8.75, y: 9.25 },
  "dyn:market-crate-dry-goods": { x: 8.75, y: 3.75 },
  "dyn:market-thank-you-card": { x: 3.25, y: 9.25 },
  "dyn:market-umbrella-sleeve": { x: 4.25, y: 10.75 },
} satisfies Record<string, Point>;

export function marketFloorEventPoint(id: string, original: Point): Point {
  if (id === "dyn:market-label-parcel" && original.x === 11.75)
    return { x: 17.25, y: 11.25 };
  if (id === "dyn:restock-sample-basket" && original.x === 10.75)
    return { x: 9.25, y: 11.75 };
  return eventAnchors[id as keyof typeof eventAnchors] ?? original;
}

export const marketFloorActors = {
  helper: { x: 8.75, y: 10.75 },
  helperReturn: { x: 16.25, y: 12.25 },
  bag: { x: 4.75, y: 10.75 },
  // Stay to the east of the packing desk so the worker does not obscure its touch target.
  work: { x: 19, y: 12.75 },
  rest: { x: 19.5, y: 13.75 },
} as const satisfies Record<string, Point>;

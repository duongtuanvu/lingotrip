import { lifeHomePlant } from "../../../packages/core/life-home-decor.ts";
import type Phaser from "phaser";
import { lifeHome } from "../../../packages/core/life-worlds.ts";
import type { World } from "../../../packages/core/world.ts";
import { hotelGuestRoomAssets } from "./hotel-guest-room.ts";
import { layerProject } from "./layered-market.ts";
import { spatialNavigation } from "./market-navigation.ts";
import {
  createFurnitureRenderer,
  slab,
  type FurnitureAsset,
} from "./projected-furniture.ts";
import { paintInteriorShell } from "./restaurant-interior.ts";

const cream = ["#f0e2cf", "#c6b29a", "#a39180"] as const;
const terracotta = ["#d29680", "#af6e5e", "#925747"] as const;
const sage = ["#99ad9b", "#748e7b", "#607165"] as const;
const graphite = ["#53636c", "#394c55", "#26373d"] as const;
const glass = ["#bfd8d5", "#8fb9b8", "#6b989a"] as const;
const entry: FurnitureAsset = {
  w: 1.08,
  d: 0.36,
  parts: [
    slab(0, 0, 1.08, 0.31, 0, 55, graphite),
    slab(0.09, 0.29, 0.9, 0.038, 2, 48, glass),
    slab(0.72, 0.32, 0.14, 0.04, 25, 2, graphite),
    slab(-0.08, -0.03, 1.24, 0.43, 55, 5, sage),
    slab(-0.06, 0.06, 1.2, 0.42, 0, 3, cream),
  ],
};
const sofa: FurnitureAsset = {
  w: 2.26,
  d: 1.16,
  parts: [
    slab(0.03, 0.03, 2.2, 1.1, 0, 13, terracotta),
    slab(0.03, 0, 2.2, 0.22, 12, 28, terracotta),
    slab(0.08, 0.32, 0.14, 0.82, 12, 13, terracotta),
    slab(2.03, 0.32, 0.14, 0.82, 12, 13, terracotta),
    slab(0.24, 0.27, 0.86, 0.78, 12, 5, cream),
    slab(1.14, 0.27, 0.86, 0.78, 12, 5, cream),
    slab(0.34, 0.27, 0.36, 0.32, 17, 9, sage),
  ],
};

const sofaWornKey = "life-home-sofa-cover-worn";
const sofaRepairedKey = "life-home-sofa-cover-repaired";

export function lifeApartmentSofaAppearance(repaired: boolean): string {
  return repaired ? sofaRepairedKey : sofaWornKey;
}

const coverEdge = ["#d6bc9b", "#b1967f", "#8f7567"] as const;
const looseHem = ["#8a5b50", "#704641", "#533936"] as const;
const sofaWorn: FurnitureAsset = {
  ...sofa,
  parts: [
    ...sofa.parts.slice(0, 5),
    // This cushion has slipped forward on its support; the open seam exposes a strip of lining.
    slab(1.23, 0.33, 0.73, 0.8, 12, 5, cream),
    slab(1.29, 0.84, 0.53, 0.17, 17, 0.7, looseHem),
    slab(1.37, 0.9, 0.31, 0.09, 17.7, 0.4, coverEdge),
    slab(1.58, 0.78, 0.24, 0.13, 17.7, 2.1, cream),
    sofa.parts[6],
  ],
};
const sofaRepaired: FurnitureAsset = {
  ...sofa,
  parts: [
    ...sofa.parts,
    slab(0.27, 0.975, 0.8, 0.04, 17, 0.5, coverEdge),
    slab(1.17, 0.975, 0.8, 0.04, 17, 0.5, coverEdge),
  ],
};

const assets: Record<string, FurnitureAsset> = {
  [lifeHomePlant.id]: {
    w: 0.58,
    d: 0.46,
    parts: [
      slab(0.03, 0.03, 0.5, 0.38, 0, 13, terracotta),
      slab(0, 0, 0.58, 0.46, 12, 3, cream),
      slab(0.06, 0.06, 0.46, 0.34, 15, 1, graphite),
      slab(0.24, 0.17, 0.09, 0.1, 16, 15, sage),
      slab(0.02, 0.17, 0.3, 0.16, 23, 4, sage),
      slab(0.26, 0.08, 0.28, 0.14, 27, 4, glass),
      slab(0.13, 0.1, 0.23, 0.18, 32, 4, sage),
    ],
  },
  [lifeHome.laundry]: {
    w: 0.55,
    d: 0.8,
    parts: [
      slab(0, 0, 0.46, 0.43, 0, 10, terracotta),
      slab(0.06, 0.06, 0.34, 0.3, 10, 2, cream),
      slab(0.1, 0.13, 0.3, 0.22, 12, 3, glass),
      slab(0, 0.53, 0.08, 0.08, 0, 31, graphite),
      slab(0.45, 0.53, 0.08, 0.08, 0, 31, graphite),
      slab(0, 0.53, 0.53, 0.08, 30, 2, cream),
      slab(0.08, 0.55, 0.16, 0.06, 17, 13, terracotta),
      slab(0.27, 0.55, 0.16, 0.06, 20, 10, glass),
    ],
  },
  [lifeHome.careDoor]: {
    w: 0.34,
    d: 1.14,
    parts: [
      slab(0, 0, 0.32, 1.14, 0, 56, graphite),
      slab(0.27, 0.12, 0.07, 0.9, 4, 47, sage),
      slab(0.32, 0.2, 0.04, 0.72, 31, 15, glass),
      slab(0.32, 0.79, 0.1, 0.15, 23, 2, cream),
      slab(0.13, 0.03, 0.3, 1.12, 0, 2, cream),
    ],
  },
  [lifeHome.door]: entry,
  [lifeHome.exit]: entry,
  [lifeHome.leaseDesk]: {
    w: 0.92,
    d: 0.56,
    parts: [
      slab(0.05, 0.05, 0.82, 0.46, 0, 19, sage),
      slab(0, 0, 0.92, 0.56, 19, 3, cream),
      slab(0.26, 0.13, 0.42, 0.25, 22, 2, terracotta),
      slab(0.29, 0.15, 0.32, 0.21, 24, 1, cream),
      slab(0.31, 0.26, 0.19, 0.018, 25, 0.5, graphite),
    ],
  },
  "life-home-bed": hotelGuestRoomAssets["guest-room-bed"],
  "life-home-wardrobe": hotelGuestRoomAssets["guest-room-wardrobe"],
  [lifeHome.kitchen]: {
    w: 2.4,
    d: 0.9,
    parts: [
      slab(0, 0, 2.4, 0.9, 0, 28, sage),
      slab(0, 0, 2.4, 0.94, 28, 4, cream),
      slab(0.13, 0.2, 0.76, 0.48, 32, 1.4, graphite),
      slab(0.55, 0.1, 0.045, 0.06, 32, 7, graphite),
      slab(1.36, 0.16, 0.8, 0.6, 32, 1.1, graphite),
      slab(0.12, 0.91, 0.25, 0.06, 18, 2, cream),
      slab(1.16, 0.91, 0.25, 0.06, 18, 2, cream),
    ],
  },
  "life-home-sofa": sofa,
  [sofaWornKey]: sofaWorn,
  [sofaRepairedKey]: sofaRepaired,
  [lifeHome.table]: {
    w: 1.25,
    d: 0.68,
    parts: [
      slab(0.08, 0.08, 0.09, 0.1, 0, 13, graphite),
      slab(1.05, 0.49, 0.09, 0.1, 0, 13, graphite),
      slab(0, 0, 1.25, 0.68, 13, 4, cream),
      slab(0.22, 0.22, 0.34, 0.19, 17, 1, sage),
    ],
  },
};
export const lifeApartmentFurniture = createFurnitureRenderer(
  "life-apartment-v1-",
  assets,
  0x4d6058,
);
const threshold = {
  x: 4.5,
  y: 7.27,
  left: 3.7,
  right: 5.3,
  back: 7.0,
  front: 7.55,
};
export const lifeCareDoorApproach = Object.freeze({ x: 1.45, y: 4.45 });
export const lifeLaundryApproach = Object.freeze({ x: 1.65, y: 5.55 });
const careDoor = Object.freeze({
  id: lifeHome.careDoor,
  kind: "object",
  x: 0.62,
  y: 4.45,
  label: "Cửa khu vệ sinh",
} as const);
const laundrySpot = Object.freeze({
  id: lifeHome.laundry,
  kind: "object",
  x: 0.68,
  y: 5.65,
  label: "Rổ và giàn phơi quần áo",
} as const);
const layouts = new Map<number, World>();
export function lifeApartmentLayout(
  world: World,
  withCare = false,
  withLaundry = false,
) {
  if (world.id !== lifeHome.world) return world;
  const key = (withCare ? 1 : 0) + (withLaundry ? 2 : 0);
  const cached = layouts.get(key);
  if (cached) return cached;
  const source = key
    ? {
        ...world,
        entities: [
          ...world.entities,
          ...(withCare ? [careDoor] : []),
          ...(withLaundry ? [laundrySpot] : []),
        ],
      }
    : world;
  const sizes = Object.fromEntries(
    source.entities.flatMap(({ id, kind }) => {
      const size = lifeApartmentFurniture.size(id);
      return kind !== "portal" && size ? [[id, size] as const] : [];
    }),
  );
  const layout = spatialNavigation(
    source,
    [
      { left: 0.28, top: 0.28, right: 8.72, bottom: 7.18 },
      {
        left: threshold.left,
        right: threshold.right,
        top: threshold.back,
        bottom: threshold.front,
      },
    ],
    sizes,
  );
  const approaches = {
    ...layout.navigation!.approaches,
    [lifeHome.bed]: { x: 1.9, y: 3.55 },
    [lifeHome.wardrobe]: { x: 4.26, y: 2.48 },
    ...(withCare ? { [lifeHome.careDoor]: lifeCareDoorApproach } : {}),
    ...(withLaundry ? { [lifeHome.laundry]: lifeLaundryApproach } : {}),
  };
  layout.navigation = { ...layout.navigation!, approaches };
  layouts.set(key, layout);
  return layout;
}
export function paintLifeApartment(scene: Phaser.Scene, world: World) {
  paintInteriorShell(scene, world, threshold, [0xe8dac5, 0xf2e6d4], {
    grout: 0xa8947c,
    rear: 0xb8c8ba,
    side: 0xdfe1d5,
    edge: 0x82948a,
    threshold: 0xacb4a6,
    trim: 0xd2d7c9,
    kick: 0x829286,
    cap: 0xdbe0d4,
  });
  const rug = scene.add.graphics().setDepth(-22);
  const inset = (
    left: number,
    top: number,
    right: number,
    bottom: number,
    color: number,
  ) => {
    rug.fillStyle(color).fillPoints(
      [
        { x: left, y: top },
        { x: right, y: top },
        { x: right, y: bottom },
        { x: left, y: bottom },
      ].map(layerProject),
      true,
    );
  };
  inset(5.66, 3.78, 8.53, 6.65, 0xb5bda5);
  inset(5.81, 3.93, 8.38, 6.5, 0xc5cab2);
}

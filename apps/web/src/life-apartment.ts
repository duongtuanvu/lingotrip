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
const assets: Record<string, FurnitureAsset> = {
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
  "life-home-kitchen": {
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
  "life-home-sofa": {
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
  },
  "life-home-table": {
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
let nav: World | undefined;
export function lifeApartmentLayout(world: World) {
  if (world.id !== lifeHome.world) return world;
  if (!nav) {
    const sizes = Object.fromEntries(
      world.entities.flatMap(({ id, kind }) => {
        const size = lifeApartmentFurniture.size(id);
        return kind !== "portal" && size ? [[id, size] as const] : [];
      }),
    );
    nav = spatialNavigation(
      world,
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
      ...nav.navigation!.approaches,
      "life-home-bed": { x: 1.9, y: 3.55 },
      "life-home-wardrobe": { x: 4.26, y: 2.48 },
    };
    nav.navigation = { ...nav.navigation!, approaches };
  }
  return nav;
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

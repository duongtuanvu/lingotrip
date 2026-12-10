import type Phaser from "phaser";
import { lifeCafe } from "../../../packages/core/life-cafe-world.ts";
import type { Point, World } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";
import { spatialNavigation } from "./market-navigation.ts";
import {
  createFurnitureRenderer,
  slab,
  type FurnitureAsset,
} from "./projected-furniture.ts";
import { paintInteriorShell } from "./restaurant-interior.ts";

const ivory = ["#f5ead8", "#cbbaaa", "#a18c79"] as const;
const elm = ["#daba96", "#aa8163", "#81614e"] as const;
const jade = ["#a7bfb0", "#759687", "#52766a"] as const;
const plum = ["#b78379", "#8c605a", "#694748"] as const;
const brass = ["#e5cb92", "#bc9c62", "#907442"] as const;
const dark = ["#677c78", "#405956", "#2e4645"] as const;
const glass = ["#c8e0df", "#96bbb9", "#789d9b"] as const;
const coffee = ["#9c6d51", "#73513e", "#50382e"] as const;
const juice = ["#f2b580", "#d8895c", "#b46549"] as const;

const assets: Readonly<Record<string, FurnitureAsset>> = {
  [lifeCafe.espresso]: {
    w: 2.2,
    d: 0.92,
    parts: [
      slab(0.04, 0.05, 2.12, 0.82, 0, 23, jade),
      slab(0.08, 0.88, 2.04, 0.04, 4, 2, brass),
      slab(0, 0, 2.2, 0.92, 23, 4, ivory),
      slab(0.15, 0.2, 1.17, 0.48, 27, 4, dark),
      slab(0.18, 0.21, 1.1, 0.31, 31, 15, dark),
      slab(0.23, 0.53, 1, 0.06, 39, 5, brass),
      slab(0.52, 0.59, 0.07, 0.11, 36, 3, dark),
      slab(0.88, 0.59, 0.07, 0.11, 36, 3, dark),
      slab(0.46, 0.54, 0.16, 0.12, 31, 4, ivory),
      slab(0.82, 0.54, 0.16, 0.12, 31, 4, ivory),
      slab(1.54, 0.2, 0.34, 0.37, 27, 9, dark),
      slab(1.59, 0.24, 0.23, 0.29, 36, 9, glass),
      slab(1.63, 0.27, 0.15, 0.2, 37, 5, coffee),
      slab(1.56, 0.22, 0.29, 0.33, 45, 2, dark),
    ],
  },
  [lifeCafe.pickup]: {
    w: 1.1,
    d: 0.8,
    parts: [
      slab(0, 0, 1.1, 0.8, 0, 24, plum),
      slab(0.1, 0.79, 0.9, 0.035, 9, 3, brass),
      slab(0, 0, 1.1, 0.8, 24, 4, elm),
      slab(0.1, 0.18, 0.54, 0.41, 28, 2, jade),
      slab(0.18, 0.24, 0.19, 0.18, 30, 5, ivory),
      slab(0.22, 0.27, 0.11, 0.11, 35, 1, coffee),
      slab(0.44, 0.25, 0.12, 0.14, 30, 8, glass),
      slab(0.46, 0.28, 0.08, 0.09, 35, 2, juice),
      slab(0.78, 0.18, 0.21, 0.36, 28, 5, dark),
      slab(0.81, 0.19, 0.15, 0.16, 33, 1, glass),
    ],
  },
  [lifeCafe.table]: {
    w: 0.96,
    d: 0.78,
    parts: [
      slab(0.31, 0.23, 0.34, 0.31, 0, 3, dark),
      slab(0.39, 0.31, 0.18, 0.16, 3, 22, dark),
      slab(0.015, 0.015, 0.93, 0.75, 25, 4, elm),
      slab(0.06, 0.06, 0.84, 0.66, 29, 1, ivory),
      slab(0.52, 0.15, 0.22, 0.32, 30, 1, jade),
      slab(0.56, 0.21, 0.15, 0.14, 31, 1, ivory),
    ],
  },
  [lifeCafe.chair]: {
    w: 0.5,
    d: 0.48,
    parts: [
      slab(0.04, 0.04, 0.09, 0.08, 0, 15, dark),
      slab(0.37, 0.36, 0.09, 0.08, 0, 15, dark),
      slab(0, 0, 0.5, 0.48, 15, 4, plum),
      slab(0.015, 0.025, 0.07, 0.43, 19, 14, plum),
      slab(0.08, 0.04, 0.38, 0.39, 19, 2, ivory),
    ],
  },
  [lifeCafe.exit]: {
    w: 1.18,
    d: 0.41,
    parts: [
      slab(0, 0, 0.13, 0.41, 0, 61, dark),
      slab(1.05, 0, 0.13, 0.41, 0, 61, dark),
      slab(0, 0, 1.18, 0.41, 61, 5, dark),
      slab(0.14, 0.13, 0.89, 0.08, 50, 9, glass),
      slab(0.12, 0.03, 0.93, 0.37, 0, 2, brass),
    ],
  },
};

const front: FurnitureAsset = {
  w: lifeCafe.facade.right - lifeCafe.facade.left,
  d: lifeCafe.facade.bottom - lifeCafe.facade.top,
  parts: [
    slab(0, 0, 1.5, 1.14, 0, 55, ivory),
    slab(0, 0, 1.5, 1.145, 0, 3, dark),
    slab(0.14, 1.11, 0.4, 0.05, 13, 25, dark),
    slab(0.19, 1.15, 0.3, 0.05, 16, 20, glass),
    slab(0.68, 1.11, 0.69, 0.05, 2, 39, dark),
    slab(0.74, 1.15, 0.58, 0.05, 7, 31, glass),
    slab(0.77, 1.2, 0.25, 0.035, 19, 2, brass),
    slab(0.02, 0.77, 1.46, 0.53, 44, 4, jade),
    slab(0.13, 1.08, 1.24, 0.05, 49, 5, dark),
    slab(0.32, 1.13, 0.88, 0.035, 50, 2, brass),
  ],
};
export const lifeCafeExteriorFurniture = createFurnitureRenderer(
  "life-cafe-exterior-v1-",
  { [lifeCafe.facadeId]: front },
  0x536c62,
);
export const lifeCafeFurniture = createFurnitureRenderer(
  "life-cafe-interior-v1-",
  assets,
  0x536c62,
);

const layouts = new WeakMap<World, World>();
export function lifeCafeInterior(world: World): World {
  if (world.id !== lifeCafe.world) return world;
  const found = layouts.get(world);
  if (found) return found;
  const { left, right, back, front } = lifeCafe.threshold;
  const layout = spatialNavigation(
    world,
    [
      { left: 0.35, right: world.width - 0.35, top: 0.35, bottom: 7.3 },
      { left, right, top: back, bottom: front },
    ],
    Object.fromEntries(
      world.entities.flatMap(({ id, kind }) => {
        const size = lifeCafeFurniture.size(id);
        return kind !== "portal" && size ? [[id, size] as const] : [];
      }),
    ),
  );
  layouts.set(world, layout);
  return layout;
}

export function paintLifeCafe(scene: Phaser.Scene, world: World) {
  paintInteriorShell(scene, world, lifeCafe.threshold, [0xecdfcc, 0xf5ead8], {
    grout: 0xbfa88f,
    rear: 0xb7cbbd,
    side: 0xe6dacc,
    edge: 0x697f74,
    threshold: 0xaebcb3,
    trim: 0xd9cfbd,
    kick: 0x81988a,
    cap: 0xe5dfd1,
  });
  const accents = scene.add.graphics().setDepth(-22);
  const mat = (a: Point, b: Point, color: number) =>
    accents
      .fillStyle(color, 1)
      .fillPoints(
        [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }].map(layerProject),
        true,
      );
  mat({ x: 1.7, y: 3.55 }, { x: 4.23, y: 5.25 }, 0xccaca2);
  mat({ x: 1.78, y: 3.63 }, { x: 4.15, y: 5.17 }, 0xdcc2b4);
  mat({ x: 4.27, y: 7.15 }, { x: 5.33, y: 7.47 }, 0xa2b5a8);
}

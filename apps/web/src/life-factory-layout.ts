import type Phaser from "phaser";
import { factoryQualitySample } from "../../../packages/core/life-factory-quality.ts";
import { lifeFactory } from "../../../packages/core/life-factory-world.ts";
import type { Point, World } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";
import { spatialNavigation } from "./market-navigation.ts";
import {
  createFurnitureRenderer,
  slab,
  type FurnitureAsset,
} from "./projected-furniture.ts";
import { paintInteriorShell } from "./restaurant-interior.ts";

const steel = ["#70828e", "#536a74", "#364a55"] as const;
const enamel = ["#e8edea", "#c9dad6", "#9caea8"] as const;
const jade = ["#62a39a", "#417f77", "#295d58"] as const;
const card = ["#e4be8c", "#ba905d", "#9a6f47"] as const;
const tape = ["#f2d2a0", "#ccae80", "#ad885d"] as const;
const boxCenters = [0.39, 1.09, 1.79, 2.49] as const;
const boxDepth = 0.51;
const boxBase = 26;
const boxHeight = 8;
const yellow = ["#f8d374", "#ca9e34", "#a17b27"] as const;
const pallet = ["#637480", "#4d606b", "#394852"] as const;
const zoneWidth = lifeFactory.pallet.width;
const zoneDepth = lifeFactory.pallet.depth;
const cartonAsset = "factory-quarantine-carton";
const benchWidth = 2.88;
const benchDepth = 0.96;
const assets: Record<string, FurnitureAsset> = {
  [lifeFactory.exit]: {
    w: 1.28,
    d: 0.38,
    parts: [
      slab(0, 0, 1.28, 0.38, 0, 2, steel),
      slab(0, 0.09, 0.13, 0.2, 2, 44, steel),
      slab(1.15, 0.09, 0.13, 0.2, 2, 44, steel),
      slab(0, 0.09, 1.28, 0.2, 46, 3, steel),
      slab(0.42, 0.13, 0.44, 0.13, 49, 4, jade),
    ],
  },
  [lifeFactory.desk]: {
    w: 1.66,
    d: 0.76,
    parts: [
      slab(0.12, 0.02, 0.18, 0.72, 0, 3, steel),
      slab(1.36, 0.02, 0.18, 0.72, 0, 3, steel),
      slab(0.12, 0.31, 0.18, 0.14, 3, 12, steel),
      slab(1.36, 0.31, 0.18, 0.14, 3, 12, steel),
      slab(0.15, 0.33, 0.12, 0.1, 15, 8, jade),
      slab(1.39, 0.33, 0.12, 0.1, 15, 8, jade),
      slab(0, 0, 1.66, 0.76, 23, 3, enamel),
      slab(1.4, 0.62, 0.17, 0.07, 21, 2, steel),
      slab(0.29, 0.17, 0.48, 0.32, 26, 1, steel),
      slab(0.33, 0.19, 0.42, 0.28, 27, 0.8, enamel),
      slab(0.84, 0.18, 0.08, 0.31, 26, 1.3, jade),
    ],
  },
  [lifeFactory.bench]: {
    w: benchWidth,
    d: benchDepth,
    parts: [
      slab(0.08, 0.08, 0.15, 0.8, 0, 3, steel),
      slab(2.65, 0.08, 0.15, 0.8, 0, 3, steel),
      slab(0.08, 0.08, 0.15, 0.8, 3, 20, steel),
      slab(2.65, 0.08, 0.15, 0.8, 3, 20, steel),
      slab(0.11, 0.2, 2.66, 0.53, 8, 2, steel),
      slab(0, 0, benchWidth, benchDepth, 23, 3, enamel),
    ],
  },
  [lifeFactory.quarantine]: {
    w: zoneWidth,
    d: zoneDepth,
    parts: [
      slab(0, 0, zoneWidth, 0.045, 0, 0.25, yellow),
      slab(0, zoneDepth - 0.045, zoneWidth, 0.045, 0, 0.25, yellow),
      slab(0, 0.045, 0.045, zoneDepth - 0.09, 0, 0.25, yellow),
      slab(zoneWidth - 0.045, 0.045, 0.045, zoneDepth - 0.09, 0, 0.25, yellow),
      slab(0.14, 0.14, 0.76, 0.5, 0, 4, pallet),
      ...[0.17, 0.29, 0.41, 0.53].map((y) =>
        slab(0.12, y, 0.8, 0.09, 4, 1.2, steel),
      ),
    ],
  },
  [cartonAsset]: {
    w: 0.48,
    d: boxDepth,
    parts: [
      slab(0, 0, 0.48, boxDepth, 0, boxHeight, card),
      slab(0.185, 0.01, 0.11, boxDepth - 0.02, boxHeight, 0.5, tape),
      slab(0.05, 0.507, 0.38, 0.017, 2, 4, enamel),
    ],
  },
  [lifeFactory.storage]: {
    w: 0.82,
    d: 1.24,
    parts: [
      slab(0, 0, 0.82, 1.24, 0, 3, steel),
      slab(0.03, 0.07, 0.08, 1.1, 3, 31, steel),
      slab(0.71, 0.07, 0.08, 1.1, 3, 31, steel),
      ...[5, 17, 29].flatMap((z) => [
        slab(0.08, 0.05, 0.66, 1.14, z, 2, steel),
        slab(0.17, 0.17, 0.46, 0.4, z + 2, 7, card),
        slab(0.16, 0.68, 0.43, 0.33, z + 2, 6, card),
      ]),
    ],
  },
};

export const factoryFurniture = createFurnitureRenderer(
  "life-factory-v2-",
  assets,
  0x324a50,
);
export function factoryLayout(world: World): World {
  if (world.id !== lifeFactory.world) return world;
  const sizes = Object.fromEntries(
    world.entities.flatMap(({ id, kind }) => {
      const size = factoryFurniture.size(id);
      if (kind === "npc") return [[id, { halfX: 0.24, halfY: 0.24 }]];
      return size && kind !== "portal" ? [[id, size]] : [];
    }),
  );
  const opening = lifeFactory.threshold;
  const layout = spatialNavigation(
    world,
    [
      { left: 0.28, top: 0.28, right: 8.72, bottom: 7.32 },
      {
        left: opening.left,
        top: opening.back,
        right: opening.right,
        bottom: opening.front,
      },
    ],
    sizes,
  );
  return {
    ...layout,
    navigation: {
      ...layout.navigation!,
      approaches: {
        ...layout.navigation!.approaches,
        [lifeFactory.supervisor]: { ...lifeFactory.approaches.supervisor },
        [lifeFactory.bench]: { ...lifeFactory.approaches.bench },
        [lifeFactory.exit]: { ...lifeFactory.approaches.exit },
        [lifeFactory.quarantine]: { ...lifeFactory.approaches.quarantine },
      },
    },
  };
}
/** Use a current-day, validated H19 record only. Scene owns sprite lifecycle. */
export function factoryCartonPlacements(
  world: World,
  moved?: {
    box: 1 | 2 | 3 | 4;
    stage: "received" | "carrying" | "parked" | "reported";
  },
) {
  if (world.id !== lifeFactory.world) return [];
  const bench = world.entities.find(({ id }) => id === lifeFactory.bench);
  if (!bench) return [];
  return boxCenters.map((offset, index) => {
    const box = ([1, 2, 3, 4] as const)[index];
    if (moved?.box === box && moved.stage === "carrying")
      return { box, location: "carry" } as const;
    if (
      moved?.box === box &&
      (moved.stage === "parked" || moved.stage === "reported")
    )
      return {
        box,
        location: "pallet",
        foot: lifeFactory.pallet,
        lift: 5.2,
      } as const;
    return {
      box,
      location: "bench",
      foot: {
        x: bench.x - benchWidth / 2 + offset,
        y: bench.y - benchDepth / 2 + 0.445,
      },
      lift: boxBase,
    } as const;
  });
}

export function factoryCartonImage(
  scene: Phaser.Scene,
  foot: Point,
  lift: number,
) {
  return factoryFurniture.image(scene, cartonAsset, layerProject(foot), lift);
}

export function factoryCartonLabels(
  world: World,
  day: number,
  moved?: Parameters<typeof factoryCartonPlacements>[1],
) {
  const sample = factoryQualitySample(day);
  return factoryCartonPlacements(world, moved).flatMap((placement) => {
    const label = sample?.[placement.box - 1];
    if (!label || placement.location === "carry") return [];
    const p = layerProject(placement.foot);
    return [{ ...label, x: p.x, y: p.y - placement.lift - boxHeight - 6 }];
  });
}
export function paintLifeFactory(scene: Phaser.Scene, world: World) {
  if (world.id !== lifeFactory.world) return;
  paintInteriorShell(
    scene,
    world,
    lifeFactory.threshold,
    [0xeeeae1, 0xe8e8df],
    {
      grout: 0x8b9e9e,
      rear: 0xc5d6d0,
      side: 0xd7e2dc,
      edge: 0x6d8789,
      threshold: 0x8eb2ab,
      trim: 0xb1c6bf,
      kick: 0x6b8181,
      cap: 0xcbdad4,
    },
  );
}

export function hitsLifeFactoryDoor(id: string, foot: Point, at: Point) {
  const frame =
    id === lifeFactory.door
      ? { halfWidth: 0.45, plane: 0.015, bottom: 2, top: 23 }
      : id === lifeFactory.exit
        ? { halfWidth: 0.64, plane: -0.1, bottom: 2, top: 46 }
        : undefined;
  if (!frame) return false;
  const start = layerProject({ x: -frame.halfWidth, y: frame.plane });
  const end = layerProject({ x: frame.halfWidth, y: frame.plane });
  const t = (at.x - foot.x - start.x) / (end.x - start.x);
  if (t < 0 || t > 1) return false;
  const height = foot.y + start.y + (end.y - start.y) * t - at.y;
  return height >= frame.bottom && height <= frame.top;
}

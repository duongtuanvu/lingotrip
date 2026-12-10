import type Phaser from "phaser";
import { lifeOffice } from "../../../packages/core/life-office-world.ts";
import type { Point, World } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";
import { spatialNavigation } from "./market-navigation.ts";
import {
  createFurnitureRenderer,
  slab,
  type FurnitureAsset,
} from "./projected-furniture.ts";
import { paintInteriorShell } from "./restaurant-interior.ts";

const threshold = lifeOffice.threshold;
export const officeStoryDeskApproach = { x: 3.5, y: 2.1 } as const;

/**
 * The painted doorposts surround an intentionally transparent opening. Its
 * vertical plane is clickable even when the renderer sees no opaque pixel.
 * This is not an enlarged hitbox over the wall, roof or nearby floor.
 */
export function hitsLifeOfficeDoor(
  id: string,
  foot: Point,
  at: Point,
): boolean {
  const frame =
    id === lifeOffice.door
      ? { halfWidth: 0.45, plane: -0.105, bottom: 2, top: 26 }
      : id === lifeOffice.exit
        ? { halfWidth: 0.62, plane: -0.09, bottom: 2, top: 46 }
        : undefined;
  if (!frame) return false;
  const start = layerProject({ x: -frame.halfWidth, y: frame.plane });
  const end = layerProject({ x: frame.halfWidth, y: frame.plane });
  const t = (at.x - foot.x - start.x) / (end.x - start.x);
  if (t < 0 || t > 1) return false;
  const height = foot.y + start.y + (end.y - start.y) * t - at.y;
  return height >= frame.bottom && height <= frame.top;
}

const frame = ["#56626f", "#3a4750", "#29353e"] as const;
const birch = ["#e9d5b9", "#c5ab8b", "#a88d72"] as const;
const enamel = ["#eaf0ed", "#c7d4d2", "#93a8aa"] as const;
const jade = ["#79b9a8", "#518a80", "#38645d"] as const;
const frost = ["#d6ecee", "#adcdd0", "#86aeb4"] as const;
const calendar = ["#fac985", "#d8a869", "#ae814d"] as const;
const chair: FurnitureAsset = {
  w: 0.56,
  d: 0.59,
  parts: [
    slab(0.22, 0, 0.12, 0.59, 0, 3, frame),
    slab(0, 0.24, 0.56, 0.11, 0, 3, frame),
    slab(0.23, 0.25, 0.1, 0.1, 3, 10, frame),
    slab(0.03, 0.07, 0.5, 0.49, 13, 4, jade),
    slab(0.03, 0.03, 0.5, 0.09, 16, 15, jade),
  ],
};
const assets: Record<string, FurnitureAsset> = {
  [lifeOffice.exit]: {
    w: 1.24,
    d: 0.34,
    parts: [
      slab(0, 0, 1.24, 0.34, 0, 2, frame),
      // Open frosted double frame: there is no opaque blocker across the path.
      slab(0, 0.08, 0.12, 0.17, 2, 43, frame),
      slab(1.12, 0.08, 0.12, 0.17, 2, 43, frame),
      slab(0, 0.08, 1.24, 0.17, 45, 3, frame),
      slab(0.42, 0.12, 0.4, 0.15, 46, 4, jade),
    ],
  },
  [lifeOffice.meetingBoard]: {
    w: 1.56,
    d: 0.42,
    parts: [
      slab(0.18, 0.04, 0.12, 0.35, 0, 15, frame),
      slab(1.24, 0.04, 0.12, 0.35, 0, 15, frame),
      slab(0, 0.02, 1.56, 0.26, 15, 25, frame),
      slab(0.05, 0.25, 1.46, 0.05, 16, 23, enamel),
      slab(0.23, 0.3, 1.04, 0.015, 33, 1.6, jade),
      slab(0.23, 0.3, 0.68, 0.015, 27, 1.5, frame),
      slab(0.23, 0.3, 0.91, 0.015, 22, 1.5, frame),
      slab(1.05, 0.3, 0.26, 0.02, 25.5, 3, calendar),
      slab(0.12, 0.24, 1.32, 0.18, 14.5, 1.5, frame),
    ],
  },
  "life-office-workstation": {
    w: 1.8,
    d: 0.87,
    parts: [
      slab(0.05, 0.05, 0.12, 0.75, 0, 22, frame),
      slab(1.63, 0.05, 0.12, 0.75, 0, 22, frame),
      slab(0, 0, 1.8, 0.87, 22, 3, birch),
      slab(0.51, 0.14, 0.47, 0.27, 25, 1.5, frame),
      slab(0.71, 0.18, 0.1, 0.12, 26, 7, frame),
      slab(0.36, 0.15, 0.84, 0.09, 30, 14, frame),
      slab(0.39, 0.23, 0.78, 0.02, 31.5, 11, frost),
      slab(0.48, 0.55, 0.63, 0.21, 25, 1.4, enamel),
      slab(1.28, 0.57, 0.12, 0.14, 25, 1.5, frame),
    ],
  },
  "life-office-task-chair": chair,
  "life-office-meeting-chair": chair,
  "life-office-file-cabinet": {
    w: 0.72,
    d: 0.64,
    parts: [
      slab(0.04, 0.04, 0.64, 0.55, 0, 25, frame),
      slab(0, 0, 0.72, 0.64, 25, 2, jade),
      ...[2, 9, 16].flatMap((z) => [
        slab(0.08, 0.57, 0.56, 0.07, z, 6, enamel),
        slab(0.24, 0.61, 0.24, 0.025, z + 3.8, 1, frame),
      ]),
    ],
  },
  "life-office-meeting-table": {
    w: 1.92,
    d: 1.08,
    parts: [
      slab(0.12, 0.06, 0.12, 0.96, 0, 21, frame),
      slab(1.67, 0.06, 0.12, 0.96, 0, 21, frame),
      slab(0, 0, 1.92, 1.08, 21, 3, birch),
      slab(0.65, 0.28, 0.45, 0.27, 24, 1, enamel),
      slab(0.69, 0.33, 0.32, 0.025, 25, 0.5, jade),
      slab(1.26, 0.59, 0.32, 0.22, 24, 1.2, calendar),
    ],
  },
};

export const officeFurniture = createFurnitureRenderer(
  "life-office-v1-",
  assets,
  0x384e54,
);

export function officeLayout(baseWorld: World): World {
  if (baseWorld.id !== lifeOffice.world) return baseWorld;
  const sizes = Object.fromEntries(
    baseWorld.entities.flatMap(({ id, kind }) => {
      const size = officeFurniture.size(id);
      if (kind === "npc") return [[id, { halfX: 0.22, halfY: 0.22 }]];
      return size && kind !== "portal" ? [[id, size]] : [];
    }),
  );
  const layout = spatialNavigation(
    baseWorld,
    [
      { left: 0.28, top: 0.28, right: 8.72, bottom: 7.32 },
      {
        left: threshold.left,
        right: threshold.right,
        top: threshold.back,
        bottom: threshold.front,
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
        [lifeOffice.exit]: { x: 4.5, y: 7.1 },
        [lifeOffice.coworker]: { x: 3.29, y: 3.68 },
        [lifeOffice.meetingBoard]: { x: 6.85, y: 1.48 },
      },
    },
  };
}

export function paintLifeOffice(scene: Phaser.Scene, world: World) {
  paintInteriorShell(scene, world, threshold, [0xefede8, 0xe4e7e4], {
    grout: 0x86999b,
    rear: 0xbed2cf,
    side: 0xd9e6e4,
    edge: 0x718b8d,
    threshold: 0x8ba5a6,
    trim: 0xbecfcb,
    kick: 0x738d91,
    cap: 0xd6e2e0,
  });
}

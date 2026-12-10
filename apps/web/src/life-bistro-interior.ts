import type Phaser from "phaser";
import { lifeBistro } from "../../../packages/core/life-bistro-world.ts";
import type { Point, World } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";
import { spatialNavigation } from "./market-navigation.ts";
import {
  createFurnitureRenderer,
  slab,
  type FurnitureAsset,
} from "./projected-furniture.ts";
import { paintInteriorShell } from "./restaurant-interior.ts";

const walnut = ["#a8795f", "#754f43", "#583b34"] as const;
const clay = ["#b47666", "#8a5149", "#613a38"] as const;
const brass = ["#dabc80", "#ad854c", "#805c38"] as const;
const ink = ["#54626a", "#3e4a52", "#303b43"] as const;
const glowing = ["#ffda8c", "#eaa45f", "#b9724c"] as const;
const rice = ["#eee0c7", "#c8ae92", "#a28b75"] as const;
const glaze = ["#9cbeb1", "#6d9389", "#4d736a"] as const;
const tea = ["#b19463", "#917044", "#715134"] as const;

const serviceChair = (frontLegs: boolean): FurnitureAsset => ({
  w: 0.66,
  d: 0.62,
  parts: [
    ...[0.042, 0.52].flatMap((x) =>
      [0.035, 0.48].map((y) => slab(x, y, 0.08, 0.08, 0, 14, walnut)),
    ),
    slab(0, 0, 0.66, 0.62, 14, 4, walnut),
    slab(0.065, 0.09, 0.53, 0.44, 18, 4, clay),
    slab(0.042, frontLegs ? 0.03 : 0.5, 0.08, 0.09, 18, 14, walnut),
    slab(0.54, frontLegs ? 0.03 : 0.5, 0.08, 0.09, 18, 14, walnut),
    slab(0.04, frontLegs ? 0.014 : 0.49, 0.58, 0.105, 26, 8, walnut),
  ],
});

const assets: Readonly<Record<string, FurnitureAsset>> = {
  [lifeBistro.counter]: {
    w: 2.5,
    d: 0.76,
    parts: [
      slab(0.04, 0.04, 2.42, 0.68, 0, 25, ink),
      slab(0.07, 0.74, 2.36, 0.035, 6, 2, brass),
      slab(0, 0, 2.5, 0.76, 25, 5, walnut),
      slab(0.2, 0.13, 0.95, 0.16, 30, 7, glaze),
      slab(0.24, 0.29, 0.77, 0.17, 30, 5, rice),
      slab(1.63, 0.16, 0.6, 0.32, 30, 3, walnut),
      slab(1.69, 0.2, 0.24, 0.22, 33, 5, rice),
      slab(2.02, 0.24, 0.13, 0.13, 33, 7, tea),
    ],
  },
  [lifeBistro.tray]: {
    w: 1.3,
    d: 0.78,
    parts: [
      slab(0.037, 0.036, 1.22, 0.7, 0, 23, glaze),
      slab(0.12, 0.73, 1.06, 0.07, 9, 2, brass),
      slab(0, 0, 1.3, 0.78, 23, 4, walnut),
      slab(0.12, 0.12, 1.06, 0.51, 27, 3, rice),
      // The kettle is on the tray, with a narrow lid, spout and side handle.
      slab(0.26, 0.26, 0.33, 0.27, 30, 4, ink),
      slab(0.22, 0.24, 0.41, 0.31, 34, 7, glaze),
      slab(0.28, 0.29, 0.28, 0.2, 41, 4, glaze),
      slab(0.39, 0.34, 0.07, 0.07, 45, 2, brass),
      slab(0.55, 0.32, 0.19, 0.08, 36, 3, glaze),
      slab(0.19, 0.34, 0.045, 0.22, 36, 3, ink),
      ...[0.82, 1.01].flatMap((x) => [
        slab(x, 0.29, 0.13, 0.16, 30, 4, rice),
        slab(x + 0.027, 0.32, 0.08, 0.09, 34, 1, tea),
      ]),
    ],
  },
  [lifeBistro.table]: {
    w: 1.9,
    d: 1.2,
    parts: [
      ...[0.16, 1.6].flatMap((x) =>
        [0.13, 0.92].map((y) => slab(x, y, 0.14, 0.14, 0, 27, walnut)),
      ),
      slab(0, 0, 1.9, 1.2, 27, 5, walnut),
      slab(0.15, 0.42, 1.6, 0.36, 32, 1.5, clay),
      ...[0.1, 0.87].flatMap((y) => [
        slab(0.69, y, 0.46, 0.21, 32, 1, glaze),
        slab(0.77, y + 0.015, 0.26, 0.17, 33, 1.5, rice),
        slab(1.09, y + 0.04, 0.11, 0.11, 33, 4, rice),
      ]),
      slab(0.92, 0.54, 0.11, 0.09, 33.5, 6, glowing),
      slab(0.945, 0.565, 0.05, 0.04, 39.5, 2, brass),
    ],
  },
  [lifeBistro.playerChair]: serviceChair(true),
  [lifeBistro.guestChair]: serviceChair(false),
  [lifeBistro.lamp]: {
    w: 0.5,
    d: 0.5,
    parts: [
      slab(0, 0, 0.5, 0.5, 0, 3, ink),
      slab(0.22, 0.22, 0.06, 0.06, 3, 46, walnut),
      slab(0.035, 0.035, 0.43, 0.43, 48, 4, brass),
      slab(0.067, 0.067, 0.366, 0.366, 51, 12, glowing),
      slab(0.092, 0.092, 0.316, 0.316, 63, 2, ink),
    ],
  },
  [lifeBistro.exit]: {
    w: 1.44,
    d: 0.38,
    parts: [
      slab(0, 0, 0.16, 0.38, 0, 59, walnut),
      slab(1.28, 0, 0.16, 0.38, 0, 59, walnut),
      slab(0, 0, 1.44, 0.38, 59, 6, walnut),
      slab(0.09, 0.2, 1.26, 0.15, 0, 2, brass),
      slab(0.32, 0.28, 0.8, 0.1, 60, 3, glowing),
    ],
  },
};

const frontage: FurnitureAsset = {
  w: lifeBistro.facade.right - lifeBistro.facade.left,
  d: lifeBistro.facade.bottom - lifeBistro.facade.top,
  parts: [
    slab(0, 0, 1.34, 1, 0, 51, ink),
    slab(0, 0.98, 1.34, 0.045, 0, 3, walnut),
    slab(0.045, 0.982, 0.31, 0.04, 15, 22, walnut),
    slab(0.083, 1.02, 0.237, 0.025, 19, 14, glowing),
    slab(0.977, 0.982, 0.31, 0.04, 15, 22, walnut),
    slab(1.014, 1.02, 0.235, 0.025, 19, 14, glowing),
    slab(0.39, 0.986, 0.56, 0.086, 0, 38, walnut),
    slab(0.45, 1.05, 0.43, 0.07, 1, 34, ink),
    slab(0.48, 1.11, 0.367, 0.025, 12, 20, glowing),
    slab(0.65, 1.134, 0.06, 0.02, 12, 20, walnut),
    slab(0.754, 1.15, 0.11, 0.036, 11, 2, brass),
    slab(0.03, 0.79, 1.28, 0.44, 42, 4, clay),
    slab(0.3, 0.972, 0.74, 0.075, 48, 6, walnut),
    slab(0.36, 1.044, 0.62, 0.02, 49, 4, brass),
    // Two amber lanterns hang beside the door, anchored to the awning.
    ...[0.21, 1.07].flatMap((x) => [
      slab(x + 0.02, 1.11, 0.048, 0.045, 37, 5, walnut),
      slab(x, 1.1, 0.093, 0.08, 30, 8, glowing),
      slab(x + 0.008, 1.1, 0.078, 0.076, 28, 2, walnut),
    ]),
  ],
};

export const lifeBistroExteriorFurniture = createFurnitureRenderer(
  "life-bistro-exterior-v1-",
  { [lifeBistro.facadeId]: frontage },
  0x473e3c,
);
export const lifeBistroFurniture = createFurnitureRenderer(
  "life-bistro-interior-v1-",
  assets,
  0x443c33,
);

const layouts = new WeakMap<World, World>();
export function lifeBistroInterior(world: World): World {
  if (world.id !== lifeBistro.world) return world;
  const previous = layouts.get(world);
  if (previous) return previous;
  const { left, right, back, front } = lifeBistro.threshold;
  const layout = spatialNavigation(
    world,
    [
      { left: 0.35, top: 0.35, right: world.width - 0.35, bottom: 8.21 },
      { left, top: back, right, bottom: front },
    ],
    Object.fromEntries(
      world.entities.flatMap(({ id, kind }) => {
        const size = lifeBistroFurniture.size(id);
        return size && kind !== "portal" ? [[id, size] as const] : [];
      }),
    ),
  );
  if (layout.navigation) {
    layout.navigation = {
      ...layout.navigation,
      approaches: {
        ...layout.navigation.approaches,
        [lifeBistro.table]: lifeBistro.tableApproach,
      },
    };
  }
  layouts.set(world, layout);
  return layout;
}

export function paintLifeBistro(scene: Phaser.Scene, world: World) {
  paintInteriorShell(scene, world, lifeBistro.threshold, [0xaab3a6, 0xb6bdae], {
    grout: 0x283b3b,
    rear: 0x556975,
    side: 0x71858b,
    edge: 0x374951,
    threshold: 0xa27b65,
    trim: 0x9d766a,
    kick: 0x665d59,
    cap: 0x8a9798,
  });
  const floor = scene.add.graphics().setDepth(-22);
  const carpet = (x: number, y: number, w: number, h: number, color: number) =>
    floor.fillStyle(color, 1).fillPoints(
      [
        { x, y },
        { x: x + w, y },
        { x: x + w, y: y + h },
        { x, y: y + h },
      ].map(layerProject),
      true,
    );

  carpet(3.45, 2.8, 3.28, 3.7, 0x9b716c);
  carpet(3.56, 2.91, 3.06, 3.48, 0xb0887a);
  carpet(3.66, 3.01, 2.86, 3.28, 0xaa7c74);
  for (const [x, y] of [
    [2, 5.15],
    [5.1, 4.6],
  ] as const) {
    const ring = (radius: number): Point[] =>
      Array.from({ length: 24 }, (_, i) => {
        const angle = (i * Math.PI) / 12;
        return layerProject({
          x: x + radius * Math.cos(angle),
          y: y + radius * Math.sin(angle),
        });
      });
    for (const radius of [1.72, 1.4, 1.1, 0.82])
      floor.fillStyle(0xffd897, 0.085).fillPoints(ring(radius), true);
  }
}

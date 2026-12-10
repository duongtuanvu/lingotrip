import type Phaser from "phaser";
import { layerProject } from "./layered-market.ts";
import {
  createFurnitureRenderer,
  slab,
  type FurnitureAsset,
} from "./projected-furniture.ts";

const wood = ["#e6c092", "#b4845d", "#8a614a"] as const;
const flax = ["#efe1c3", "#bfaa88", "#958368"] as const;
const slate = ["#647879", "#4a6064", "#364e55"] as const;
const jade = ["#a1c3bd", "#76a49e", "#557e7c"] as const;
const pale = ["#eef0dd", "#d3ddcb", "#b0c0b2"] as const;

type XY = { x: number; y: number };
const eggTray = {
  w: 1.2,
  d: 0.56,
  parts: [
    // Warm feet reach the floor. Each is recessed beneath the usable top.
    ...[0.09, 0.98].flatMap((x) =>
      [0.055, 0.425].map((y) => slab(x, y, 0.115, 0.082, 0, 14, wood)),
    ),
    slab(0.05, 0.04, 1.1, 0.48, 12, 4, wood),
    slab(0.035, 0.035, 1.13, 0.49, 16, 3.2, wood),
    slab(0.075, 0.06, 1.05, 0.395, 19.2, 1.4, flax),
    slab(0.075, 0.06, 1.05, 0.033, 20.6, 2.6, flax),
    slab(0.075, 0.063, 0.033, 0.388, 20.6, 2.0, flax),
    slab(1.092, 0.063, 0.033, 0.388, 20.6, 2.0, flax),
    slab(0.076, 0.434, 1.046, 0.029, 20.6, 2.4, flax),
  ],
} satisfies FurnitureAsset;
const meatCase = {
  w: 1.44,
  d: 0.72,
  parts: [
    slab(0.09, 0.07, 1.26, 0.58, 0, 5, slate),
    slab(0.025, 0.02, 1.39, 0.68, 5, 19, jade),
    slab(0.026, 0.676, 1.388, 0.025, 9.6, 9.5, pale),
    ...[0.22, 0.285, 0.35].map((x) =>
      slab(x, 0.702, 0.043, 0.012, 11, 3.1, slate),
    ),
    slab(0.04, 0.035, 1.36, 0.65, 24, 2, pale),
    slab(0.075, 0.07, 1.29, 0.58, 26, 1.5, jade),
  ],
} satisfies FurnitureAsset;

export const marketFreshAssets = {
  "market-egg-tray": eggTray,
  "market-meat-case": meatCase,
} as const;
export type MarketFreshFixtureId = keyof typeof marketFreshAssets;

export const marketFreshFixtureLooks = {
  "market-egg-tray": { height: 35, expectedVisibleProducts: 6 },
  "market-meat-case": { height: 42, expectedVisibleProducts: 2 },
} as const;

const midpoint = { x: 128, y: 116 };
function project(a: FurnitureAsset, x: number, y: number, z: number): XY {
  const p = layerProject({ x: x - a.w / 2, y: y - a.d / 2 });
  return { x: midpoint.x + p.x, y: midpoint.y + p.y - z };
}

// Draw in the same texture's center-origin z=0 frame. Render flats with
// the shared Part/Slab renderer; curved products keep their own silhouettes.
type Draw = CanvasRenderingContext2D;
function polygon(ctx: Draw, points: readonly XY[], fill: string) {
  ctx.beginPath();
  for (const [i, p] of points.entries()) {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function egg(ctx: Draw, x: number, y: number, brown: boolean) {
  ctx.beginPath();
  ctx.ellipse(x + 0.55, y + 0.35, 3.8, 2.0, 0.11, 0, 2 * Math.PI);
  ctx.fillStyle = "#745f4759";
  ctx.fill();
  const shell = ctx.createLinearGradient(x - 2.4, y - 7, x + 3.7, y + 1);
  shell.addColorStop(0, brown ? "#fff1d6" : "#fffdf5");
  shell.addColorStop(0.55, brown ? "#deb58a" : "#f2e5c9");
  shell.addColorStop(1, brown ? "#b7835e" : "#cbb996");
  ctx.beginPath();
  ctx.moveTo(x - 0.1, y - 8.3);
  ctx.bezierCurveTo(x - 1.95, y - 8.5, x - 4.3, y - 4.0, x - 3.9, y - 2.0);
  ctx.bezierCurveTo(x - 3.2, y + 2.8, x + 3.4, y + 2.0, x + 4.0, y - 2.2);
  ctx.bezierCurveTo(x + 4.4, y - 4.5, x + 2.2, y - 8.6, x - 0.1, y - 8.3);
  ctx.closePath();
  ctx.fillStyle = shell;
  ctx.fill();
}
const cups = [
  [0.29, 0.152],
  [0.6, 0.152],
  [0.91, 0.152],
  [0.29, 0.348],
  [0.6, 0.348],
  [0.91, 0.348],
] as const;

function packs(ctx: Draw) {
  for (const x of [0.2, 0.79]) {
    const points = [
      project(meatCase, x, 0.18, 27.65),
      project(meatCase, x + 0.46, 0.18, 27.65),
      project(meatCase, x + 0.46, 0.52, 27.65),
      project(meatCase, x, 0.52, 27.65),
    ];
    polygon(ctx, points, "#2b514f");
    const p = project(meatCase, x + 0.218, 0.344, 28.9);
    const color = ctx.createLinearGradient(p.x - 5, p.y - 5, p.x + 7, p.y + 5);
    color.addColorStop(0, "#fbe1d2");
    color.addColorStop(0.65, "#e7a698");
    color.addColorStop(1, "#c98276");
    ctx.beginPath();
    ctx.moveTo(p.x - 8.2, p.y + 0.7);
    ctx.bezierCurveTo(
      p.x - 11,
      p.y - 2,
      p.x - 5,
      p.y - 5.9,
      p.x + 0.8,
      p.y - 5.1,
    );
    ctx.bezierCurveTo(
      p.x + 8.0,
      p.y - 5.6,
      p.x + 9.4,
      p.y - 1.7,
      p.x + 6.2,
      p.y + 1.1,
    );
    ctx.bezierCurveTo(
      p.x + 3.2,
      p.y + 3.7,
      p.x - 1.9,
      p.y + 5.3,
      p.x - 8.2,
      p.y + 0.7,
    );
    ctx.fillStyle = color;
    ctx.fill();
    // The pale packing labels are intentionally blank. Product names can
    // be added later only from the corresponding authored language source.
    polygon(
      ctx,
      [
        project(meatCase, x + 0.31, 0.37, 29.4),
        project(meatCase, x + 0.43, 0.37, 29.4),
        project(meatCase, x + 0.43, 0.48, 29.4),
        project(meatCase, x + 0.31, 0.48, 29.4),
      ],
      "#fff2d4",
    );
  }
}

export function paintMarketFreshFixture(ctx: Draw, id: MarketFreshFixtureId) {
  if (id === "market-egg-tray") {
    const ordered = [...cups].sort(([x, y], [a, b]) => x + y - a - b);
    for (const [i, [x, y]] of ordered.entries()) {
      const p = project(eggTray, x, y, 21);
      egg(ctx, p.x, p.y, i % 3 !== 1);
    }
    return;
  }
  packs(ctx);
  const p = (x: number, y: number, z: number) => project(meatCase, x, y, z);
  // A closed transparent lid, sloped to the shopper; no open void.
  polygon(
    ctx,
    [
      p(0.065, 0.071, 38),
      p(1.375, 0.071, 38),
      p(1.375, 0.635, 31),
      p(0.065, 0.635, 31),
    ],
    "#d6f6f626",
  );
  polygon(
    ctx,
    [
      p(0.065, 0.635, 31),
      p(1.375, 0.635, 31),
      p(1.375, 0.635, 28),
      p(0.065, 0.635, 28),
    ],
    "#effcfce1",
  );
  polygon(
    ctx,
    [
      p(1.375, 0.071, 38),
      p(1.375, 0.635, 31),
      p(1.375, 0.635, 28),
      p(1.375, 0.071, 26),
    ],
    "#91c3cd2f",
  );
  const rail = (x0: number, x1: number, y0: number, y1: number, fill: string) =>
    polygon(
      ctx,
      [
        p(x0, y0, 39 - 12 * y0),
        p(x1, y0, 39 - 12 * y0),
        p(x1, y1, 39 - 12 * y1),
        p(x0, y1, 39 - 12 * y1),
      ],
      fill,
    );
  rail(0.065, 1.375, 0.055, 0.095, "#f5fcf2");
  rail(0.065, 0.105, 0.055, 0.635, "#abcfd3");
  rail(1.335, 1.375, 0.055, 0.635, "#a1c7cc");
  rail(0.53, 0.88, 0.6, 0.64, "#637d7e");
  rail(0.57, 0.84, 0.603, 0.626, "#e4f0e9");
  rail(0.19, 0.25, 0.12, 0.46, "#f1ffff73");
}

const prefix = "market-fresh-fixture:";
const ground = createFurnitureRenderer(prefix, marketFreshAssets, 0x4d605e);
const decorated = new WeakSet<Phaser.Textures.CanvasTexture>();

export const marketFreshFurniture: typeof ground = {
  size: ground.size,
  contact: ground.contact,
  image(scene, id, at, lift) {
    if (!Object.hasOwn(marketFreshAssets, id)) return;
    const sprite = ground.image(scene, id, at, lift);
    if (!sprite) return;
    const texture = scene.textures.get(
      prefix + id,
    ) as Phaser.Textures.CanvasTexture;
    if (!decorated.has(texture)) {
      paintMarketFreshFixture(texture.getContext(), id as MarketFreshFixtureId);
      texture.refresh();
      decorated.add(texture);
    }
    return sprite;
  },
};

import { useCartoonArt } from "./visual-defaults.ts";
import type Phaser from "phaser";
import type { Point, World } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";
import { spatialNavigation } from "./market-navigation.ts";
import {
  createFurnitureRenderer,
  slab,
  type FurnitureAsset,
} from "./projected-furniture.ts";

const wood = ["#bf9a78", "#9f795c", "#785b49"] as const;
const teal = ["#83b9b1", "#619b96", "#4b7e7c"] as const;
const cream = ["#f0e6cf", "#d6c8af", "#aaa699"] as const;
const white = ["#f5f2e8", "#d8d9ce", "#aebcb5"] as const;
const navy = ["#7d969a", "#587277", "#3d585c"] as const;
const blue = ["#acd8dc", "#83b4bc", "#668f99"] as const;
const red = ["#d8988d", "#ad6f68", "#8a5c59"] as const;
const leaf = ["#b4c47d", "#91a668", "#6e935e"] as const;
const gold = ["#f0d2a0", "#cfad7f", "#a4876d"] as const;
const tree: FurnitureAsset = {
  w: 1.05,
  d: 0.94,
  parts: [
    slab(0.37, 0.27, 0.31, 0.36, 0, 24, wood),
    slab(0.17, 0.12, 0.71, 0.7, 22, 14, leaf),
    slab(0.055, 0.23, 0.78, 0.61, 34, 11, leaf),
    slab(0.28, 0.12, 0.63, 0.62, 43, 11, leaf),
  ],
};
const lamp: FurnitureAsset = {
  w: 0.44,
  d: 0.42,
  parts: [
    slab(0.07, 0.06, 0.3, 0.3, 0, 3, navy),
    slab(0.19, 0.18, 0.07, 0.07, 3, 43, navy),
    slab(0.16, 0.14, 0.14, 0.14, 46, 5, gold),
    slab(0.12, 0.1, 0.23, 0.21, 51, 2, navy),
  ],
};
const rail: FurnitureAsset = {
  w: 1.01,
  d: 0.24,
  parts: [
    slab(0.04, 0.05, 0.1, 0.14, 0, 16, navy),
    slab(0.86, 0.05, 0.1, 0.14, 0, 16, navy),
    slab(0, 0.08, 1.01, 0.06, 7, 3, teal),
    slab(0, 0.08, 1.01, 0.06, 14, 3, teal),
  ],
};
const board = (
  style: "sign" | "intro" | "people" | "family" | "calendar" | "notice",
): FurnitureAsset => ({
  w: style === "sign" ? 1.1 : 0.88,
  d: 0.4,
  parts: [
    slab(0.13, 0.08, 0.61, 0.23, 0, 3, cream),
    slab(0.19, 0.12, 0.08, 0.12, 3, 28, navy),
    slab(0.62, 0.12, 0.08, 0.12, 3, 28, navy),
    slab(
      0,
      0.07,
      0.88,
      0.17,
      25,
      18,
      style === "sign" ? teal : style === "notice" ? gold : cream,
    ),
    slab(
      0.064,
      0.247,
      0.75,
      0.025,
      28,
      12,
      style === "people" || style === "family" ? blue : white,
    ),
    ...(style === "family" || style === "people"
      ? [
          slab(0.15, 0.274, 0.18, 0.012, 29, 7, red),
          slab(0.36, 0.274, 0.14, 0.012, 31, 5, wood),
          slab(0.58, 0.274, 0.13, 0.012, 28, 8, teal),
        ]
      : style === "calendar"
        ? [
            ...[0.22, 0.42, 0.62].flatMap((x) => [
              slab(x, 0.275, 0.05, 0.012, 30, 2, navy),
              slab(x, 0.275, 0.05, 0.012, 35, 2, red),
            ]),
          ]
        : [
            slab(0.16, 0.277, 0.55, 0.013, 35, 2, navy),
            slab(0.22, 0.275, 0.38, 0.014, 31, 1.2, navy),
          ]),
  ],
});
const rack = (
  colors: ReadonlyArray<
    | typeof blue
    | typeof red
    | typeof leaf
    | typeof navy
    | typeof white
    | typeof gold
  >,
): FurnitureAsset => ({
  w: 1.24,
  d: 0.66,
  parts: [
    slab(0.03, 0.04, 1.18, 0.57, 0, 5, navy),
    slab(0, 0.035, 0.075, 0.55, 5, 27, wood),
    slab(1.16, 0.035, 0.075, 0.55, 5, 27, wood),
    slab(0, 0.02, 1.24, 0.63, 11, 3, wood),
    slab(0, 0.02, 1.24, 0.63, 23, 3, wood),
    ...colors.flatMap((c, i) => [
      slab(0.15 + i * 0.31, 0.17, 0.21, 0.27, 14, 6, c),
      slab(0.18 + i * 0.31, 0.19, 0.2, 0.28, 26, 5, c),
    ]),
  ],
});
const decor: Record<string, FurnitureAsset> = {
  pavilion: {
    w: 4.12,
    d: 1.86,
    parts: [
      slab(0, 0, 4.12, 1.86, 0, 66, cream),
      slab(0, 1.83, 4.12, 0.05, 0, 5, navy),
    ],
  },
  "station-door": {
    w: 1.7,
    d: 0.33,
    parts: [
      slab(0, 0, 1.7, 0.33, 0, 4, white),
      slab(0.03, 0.05, 1.64, 0.22, 4, 64, navy),
      slab(0.14, 0.28, 0.62, 0.021, 8, 56, blue),
      slab(0.94, 0.28, 0.62, 0.021, 8, 56, blue),
      slab(0.67, 0.31, 0.06, 0.012, 35, 8, gold),
      slab(0.96, 0.31, 0.06, 0.012, 35, 8, gold),
      slab(0, 0.045, 1.7, 0.24, 68, 5, teal),
    ],
  },
  "tree-a": tree,
  "tree-b": tree,
  "tree-c": tree,
  "tree-d": tree,
  "tree-e": tree,
  "tree-f": tree,
  "rail-a": rail,
  "rail-b": rail,
  lamp,
  "lamp-b": lamp,
  sign: board("sign"),
  "intro-sign": board("intro"),
  "people-board": board("people"),
  "family-picture": board("family"),
  "day-calendar": board("calendar"),
  "meeting-notice": board("notice"),
  "greeting-bench": {
    w: 1.42,
    d: 0.62,
    parts: [
      slab(0.1, 0.16, 0.14, 0.34, 0, 15, navy),
      slab(1.16, 0.16, 0.14, 0.34, 0, 15, navy),
      slab(0, 0.17, 1.42, 0.44, 15, 4, wood),
      slab(0.08, 0.05, 1.26, 0.16, 22, 7, teal),
      slab(0.17, 0.07, 0.11, 0.13, 15, 11, navy),
      slab(1.17, 0.07, 0.11, 0.13, 15, 11, navy),
    ],
  },
  "story-shelf": rack([blue, red, gold]),
  "class-materials": rack([gold, white, blue]),
  "primary-colors": rack([red, blue, white]),
  "paint-cards": {
    w: 1.28,
    d: 0.75,
    parts: [
      slab(0.1, 0.11, 0.17, 0.55, 0, 15, navy),
      slab(1.03, 0.11, 0.17, 0.55, 0, 15, navy),
      slab(0, 0, 1.28, 0.75, 15, 4, wood),
      slab(0.1, 0.12, 1.07, 0.5, 19, 2, cream),
      slab(0.2, 0.23, 0.26, 0.26, 21, 3, leaf),
      slab(0.54, 0.23, 0.26, 0.26, 21, 3, white),
      slab(0.86, 0.23, 0.22, 0.26, 21, 3, navy),
    ],
  },
  "travel-wear": {
    w: 1.34,
    d: 0.72,
    parts: [
      ...[0.06, 1.16].map((x) => slab(x, 0.06, 0.13, 0.56, 0, 37, navy)),
      slab(0, 0.16, 1.34, 0.075, 37, 3, navy),
      ...[0.19, 0.54, 0.88].flatMap((x, i) => [
        slab(x, 0.12, 0.24, 0.14, 17, 15, [blue, red, gold][i]),
        slab(x - 0.055, 0.16, 0.35, 0.12, 27, 5, [blue, red, gold][i]),
      ]),
      slab(0.13, 0.09, 1.07, 0.57, 0, 6, wood),
    ],
  },
};
const courtObjects = createFurnitureRenderer(
  "tutorial-court-v1-",
  decor,
  0x5a675c,
);
// Project the upper façade as a separate fixed-depth piece: the common
// furniture atlas is intentionally small and would clip a full-height roof.
const upperFacade = createFurnitureRenderer(
  "tutorial-court-upper-v1-",
  {
    roof: {
      w: 4.12,
      d: 1.86,
      parts: [
        slab(0, 0, 4.12, 1.86, 0, 42, cream),
        slab(0, 0, 4.12, 1.86, 42, 4, navy),
        slab(0, 0, 4.12, 1.86, 46, 3, white),
        slab(0.23, 1.84, 3.64, 0.06, 16, 17, teal),
        ...[0.31, 1.18, 2.03, 2.9].map((x) =>
          slab(x, 1.91, 0.75, 0.023, 19, 9, blue),
        ),
        slab(0.15, 1.88, 3.83, 0.25, 10, 4, white),
      ],
    },
  },
  0x5a675c,
);
export const usesLayeredCourtyard = (id: string, query: string) =>
  id === "courtyard" && new URLSearchParams(query).get("tutorial") !== "legacy";
export function usesCourtyardCartoon(id: string, query: string) {
  const flags = new URLSearchParams(query);
  return (
    usesLayeredCourtyard(id, query) &&
    flags.get("courtyardArt") !== "original" &&
    (flags.get("courtyardArt") === "cartoon" || useCartoonArt(flags))
  );
}
const cartoon = () =>
  usesCourtyardCartoon("courtyard", globalThis.location?.search ?? "");

const honey = ["#ddac7e", "#be8b63", "#8d624c"] as const;
const mint = ["#a0c9af", "#759f8c", "#537b6e"] as const;
const paleStone = ["#fbf1dc", "#e4d4b8", "#c7b79f"] as const;
const sunGlaze = ["#fff9e7", "#e8dfc8", "#c4c5ac"] as const;
const frame = ["#6a8688", "#486e73", "#385659"] as const;
const glass = ["#cbeced", "#9ecfd6", "#648d95"] as const;
const terracotta = ["#da927d", "#bb7564", "#9b5c55"] as const;
const garden = ["#c3cc81", "#a7b86d", "#76995c"] as const;
const brass = ["#f7d995", "#d6ad71", "#aa875f"] as const;

type Paint = FurnitureAsset["parts"][number]["paint"];
const materials = new Map<Paint, Paint>([
  [wood, honey],
  [teal, mint],
  [cream, paleStone],
  [white, sunGlaze],
  [navy, frame],
  [blue, glass],
  [red, terracotta],
  [leaf, garden],
  [gold, brass],
]);
function softMaterials(asset: FurnitureAsset): FurnitureAsset {
  return {
    ...asset,
    parts: asset.parts.map((part) => ({
      ...part,
      paint: materials.get(part.paint) ?? part.paint,
    })),
  };
}
const cartoonObjects: Record<string, FurnitureAsset> = Object.fromEntries(
  Object.entries(decor).map(([id, asset]) => [id, softMaterials(asset)]),
);
cartoonObjects.pavilion = {
  ...decor.pavilion,
  parts: [
    slab(0, 0, 4.12, 1.86, 0, 4, frame),
    slab(0.03, 0.01, 4.06, 1.83, 4, 62, paleStone),
    ...[0.25, 2.96].flatMap((x) => [
      slab(x, 1.81, 0.93, 0.06, 18, 31, frame),
      slab(x + 0.045, 1.865, 0.84, 0.024, 20, 27, glass),
      slab(x + 0.435, 1.895, 0.06, 0.019, 20, 27, mint),
      slab(x + 0.045, 1.888, 0.84, 0.019, 31, 2, mint),
      slab(x - 0.06, 1.84, 1.05, 0.16, 18, 2, sunGlaze),
    ]),
    slab(0.12, 1.84, 3.88, 0.025, 55, 2, brass),
  ],
};
cartoonObjects["day-calendar"] = {
  ...decor["day-calendar"],
  parts: [
    ...softMaterials(decor["day-calendar"]).parts.slice(0, 4),
    slab(0.068, 0.241, 0.744, 0.034, 27.2, 13.5, sunGlaze),
    slab(0.074, 0.278, 0.732, 0.019, 37.1, 3.2, terracotta),
    ...[0.23, 0.62].map((x) => slab(x, 0.279, 0.043, 0.025, 39, 3.1, frame)),
    ...Array.from({ length: 21 }, (_, i) =>
      slab(
        0.142 + (i % 7) * 0.086,
        0.283,
        0.055,
        0.013,
        28.6 + Math.floor(i / 7) * 2.75,
        1.7,
        i === 10 ? terracotta : i % 7 === 6 ? brass : frame,
      ),
    ),
  ],
};
const front = cartoonObjects["station-door"];
front.parts.push(
  ...[0.14, 0.94].map((x) => slab(x, 0.303, 0.62, 0.014, 18, 2.4, mint)),
  slab(0.07, 0.286, 1.56, 0.037, 58, 3, sunGlaze),
);
const newCourt = createFurnitureRenderer(
  "tutorial-court-cartoon-v1-",
  cartoonObjects,
  0x61724f,
);
const newUpper = createFurnitureRenderer(
  "tutorial-court-upper-cartoon-v1-",
  {
    roof: {
      w: 4.12,
      d: 1.86,
      parts: [
        slab(0, 0, 4.12, 1.86, 0, 42, paleStone),
        slab(0, 0, 4.12, 1.86, 42, 4, frame),
        slab(0, 0, 4.12, 1.86, 46, 3, sunGlaze),
        slab(0.09, 0.08, 3.94, 1.68, 49, 2, mint),
        slab(0.23, 1.84, 3.64, 0.06, 16, 17, mint),
        ...[0.31, 1.18, 2.03, 2.9].flatMap((x) => [
          slab(x, 1.914, 0.75, 0.021, 19, 9, glass),
          slab(x + 0.35, 1.938, 0.055, 0.014, 19, 9, frame),
        ]),
        slab(0.15, 1.88, 3.83, 0.25, 10, 4, sunGlaze),
      ],
    },
  },
  0x61724f,
);
export const courtyardCartoonFootprint = newCourt.size;
export const courtyardFurniture = {
  ...courtObjects,
  contact(scene: Phaser.Scene, id: string, point: Point) {
    (cartoon() ? newCourt : courtObjects).contact(scene, id, point);
  },
  image(scene: Phaser.Scene, id: string, point: Point, lift: number) {
    const variant = cartoon();
    const body =
      (variant && newCourt.image(scene, id, point, lift)) ||
      courtObjects.image(scene, id, point, lift);
    if (id === "pavilion")
      (variant ? newUpper : upperFacade)
        .image(scene, "roof", point, lift + 66)
        ?.setDepth(point.y + 0.05);
    return body;
  },
};

export function courtyardArrival(from: string, to: string, query: string) {
  return from === "station" && usesLayeredCourtyard(to, query)
    ? { x: 6.45, y: 4.74 }
    : undefined;
}
const at: Record<string, Point> = {
  pavilion: { x: 6.45, y: 2.44 },
  "station-door": { x: 6.45, y: 3.52 },
  lan: { x: 6.21, y: 6.16 },
  sign: { x: 8.11, y: 4.71 },
  "intro-sign": { x: 4.68, y: 4.63 },
  "people-board": { x: 10.12, y: 5.32 },
  "family-picture": { x: 2.42, y: 6.22 },
  "day-calendar": { x: 3.64, y: 10.13 },
  "meeting-notice": { x: 2.07, y: 11.51 },
  "greeting-bench": { x: 2.46, y: 8.01 },
  "story-shelf": { x: 10.5, y: 6.83 },
  "primary-colors": { x: 10.5, y: 8.36 },
  "paint-cards": { x: 10.5, y: 9.9 },
  "class-materials": { x: 10.5, y: 11.45 },
  "travel-wear": { x: 3.24, y: 4.23 },
  "tree-a": { x: 1.4, y: 4.55 },
  "tree-b": { x: 10.82, y: 3.37 },
  "tree-c": { x: 12.48, y: 8.16 },
  "tree-d": { x: 1.48, y: 9.73 },
  "tree-e": { x: 11.89, y: 1.97 },
  "tree-f": { x: 1.6, y: 1.92 },
  pond: { x: 12.1, y: 10.86 },
  "rail-a": { x: 10.85, y: 12.47 },
  "rail-b": { x: 11.9, y: 12.47 },
  lamp: { x: 4.38, y: 6.97 },
  "lamp-b": { x: 8.83, y: 6.85 },
};
export function tutorialCourtyard(base: World): World {
  const entities = base.entities.map((e) => ({ ...e, ...at[e.id] }));
  return spatialNavigation(
    { ...base, entities, spawn: { x: 6.45, y: 8.15 } },
    [
      { left: 0.5, top: 3.45, right: 11.31, bottom: 12.6 },
      { left: 0.52, top: 1.5, right: 4.4, bottom: 4.02 },
      { left: 8.55, top: 1.5, right: 13.5, bottom: 9.12 },
    ],
    Object.fromEntries(
      entities.flatMap((e) => {
        const size = courtyardFurniture.size(e.id);
        return size && e.kind !== "portal" ? [[e.id, size] as const] : [];
      }),
    ),
  );
}
const cartoonPaving: Partial<Record<number, number>> = {
  0xb9c6a7: 0xc6d3ac,
  0xe2e0cf: 0xeee5d0,
  0xd9decc: 0xe7dfc9,
  0x9ba98f: 0xaeaa91,
  0xc3d4c4: 0xd2ddc6,
  0x99aaa1: 0xa6b59c,
  0xadbfb1: 0xb4c3a8,
  0xb2c493: 0xc0d09a,
  0x849b74: 0x93a880,
  0x83b2b0: 0x89bab8,
  0x819e94: 0x80a69a,
  0xc6cab5: 0xd6dfc3,
  0xa0cac4: 0xb1d9d0,
  0xc2d7ce: 0xd2e1d5,
  0x9eb8aa: 0xa7ba9f,
};
export function paintTutorialCourtyard(scene: Phaser.Scene, world: World) {
  const variant = usesCourtyardCartoon(
    world.id,
    globalThis.location?.search ?? "",
  );
  if (variant) {
    scene.game.canvas.dataset.courtyardArt = "cartoon";
    scene.events.once("shutdown", () => {
      delete scene.game.canvas.dataset.courtyardArt;
    });
  } else delete scene.game.canvas.dataset.courtyardArt;
  const tone = (color: number) =>
    (variant ? cartoonPaving[color] : undefined) ?? color;
  const f = scene.add.graphics().setDepth(-22);
  const patch = (
    x: number,
    y: number,
    w: number,
    h: number,
    color: number,
    line?: number,
  ) => {
    const pts = [
      { x, y },
      { x: x + w, y },
      { x: x + w, y: y + h },
      { x, y: y + h },
    ].map(layerProject);
    f.fillStyle(tone(color)).fillPoints(pts, true);
    if (line) f.lineStyle(0.6, tone(line), 0.37).strokePoints(pts, true);
  };
  patch(0, 0, world.width, world.height, 0xb9c6a7);
  for (let x = 0.5; x < 13.4; x++)
    for (let y = 1.51; y < 12.47; y++)
      patch(x, y, 1, 1, Math.floor(x + y) % 2 ? 0xe2e0cf : 0xd9decc, 0x9ba98f);
  patch(4.61, 3.44, 3.69, 9.05, 0xc3d4c4, 0x99aaa1);
  for (let y = 3.63; y < 12.2; y += 0.56) patch(4.67, y, 3.55, 0.021, 0xadbfb1);
  patch(0.6, 3.52, 1.29, 1.75, 0xb2c493, 0x849b74);
  patch(0.6, 8.91, 1.67, 1.53, 0xb2c493, 0x849b74);
  patch(11.4, 9.13, 2.1, 3.37, 0x83b2b0, 0x819e94);
  patch(11.4, 9.18, 0.08, 3.22, 0xc6cab5);
  for (let x = 11.51; x < 13.4; x += 0.29)
    for (let y = 9.33; y < 12.4; y += 0.63) patch(x, y, 0.14, 0.025, 0xa0cac4);
  patch(9.7, 6.32, 1.47, 5.63, 0xc2d7ce, 0x9eb8aa);
  if (variant) {
    // The planted spaces remain off the existing path; border markers and
    // entrance tiles are projected onto the paving, not a walkable overlay.
    for (const x of [4.63, 8.23]) patch(x, 3.6, 0.035, 8.62, 0xb0c3a5);
    for (const x of [5.79, 6.05, 6.31, 6.57, 6.83, 7.09])
      patch(x, 4.21, 0.16, 0.05, 0xe0c598);
  }
}

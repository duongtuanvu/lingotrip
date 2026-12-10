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

const stone = ["#ddd6c6", "#b5af9d", "#928d81"] as const;
const wine = ["#c37161", "#994e49", "#713a37"] as const;
const gold = ["#ecc785", "#c09553", "#9e7341"] as const;
const tile = ["#e5ba6b", "#bb8240", "#965732"] as const;
const deep = ["#5c756d", "#3c5a54", "#29433f"] as const;
const clear = ["#dcebea", "#a7c3be", "#7fa4a1"] as const;
const wood = ["#bf936d", "#987050", "#765940"] as const;
const white = ["#fff4dd", "#e5d8bd", "#bba98a"] as const;
const green = ["#a9c590", "#779e71", "#4d794e"] as const;

function gate(w: number, d: number, monumental: boolean): FurnitureAsset {
  const beam = monumental ? 59 : 42;
  return {
    w,
    d,
    parts: [
      slab(0, 0, w, d, 0, 4, stone),
      ...[0.13, w - 0.46].flatMap((x) => [
        slab(x - 0.04, 0.16, 0.42, d - 0.25, 4, 6, stone),
        slab(x, 0.25, 0.34, d - 0.42, 10, beam - 10, wine),
        slab(x + 0.034, d - 0.17, 0.27, 0.045, 16, 27, gold),
      ]),
      slab(0.14, 0.17, w - 0.28, d - 0.34, beam - 7, 11, deep),
      slab(0, 0, w, d, beam + 4, 5, wood),
      slab(0.03, 0.08, w - 0.06, d - 0.16, beam + 9, 6, tile),
      slab(0.19, 0.22, w - 0.38, d - 0.44, beam + 15, 6, tile),
      slab(0.42, 0.36, w - 0.84, d - 0.72, beam + 21, 5, tile),
      slab(0.62, 0.48, w - 1.24, 0.1, beam + 26, 6, gold),
      ...[0, w - 0.19].map((x) => slab(x, 0, 0.19, 0.18, beam + 9, 7, gold)),
      slab(w / 2 - 0.34, d - 0.075, 0.68, 0.06, beam - 2, 4, gold),
    ],
  };
}
function hall(w: number, d: number): FurnitureAsset {
  return {
    w,
    d,
    parts: [
      slab(0, 0, w, d, 0, 9, stone),
      slab(0.1, 0.13, w - 0.2, d - 0.5, 9, 33, wine),
      ...[0.23, 0.88, w - 0.51].map((x) =>
        slab(x, d - 0.37, 0.2, 0.11, 13, 24, deep),
      ),
      slab(0, 0, w, d, 42, 5, wood),
      slab(0.09, 0.06, w - 0.18, d - 0.12, 47, 7, tile),
      slab(0.3, 0.17, w - 0.6, d - 0.34, 54, 7, tile),
      slab(0.51, 0.31, w - 1.02, d - 0.62, 61, 5, tile),
      slab(0.75, 0.39, w - 1.5, 0.08, 66, 3, gold),
    ],
  };
}
const lantern: FurnitureAsset = {
  w: 0.5,
  d: 0.5,
  parts: [
    slab(0.05, 0.05, 0.4, 0.4, 0, 6, stone),
    slab(0.17, 0.17, 0.16, 0.16, 6, 27, wine),
    slab(0.08, 0.08, 0.34, 0.34, 33, 3, wood),
    slab(0.11, 0.11, 0.28, 0.28, 36, 11, gold),
    slab(0.06, 0.06, 0.38, 0.38, 47, 5, deep),
  ],
};
const seat: FurnitureAsset = {
  w: 1.5,
  d: 0.52,
  parts: [
    slab(0.1, 0.1, 0.19, 0.31, 0, 11, stone),
    slab(1.21, 0.1, 0.19, 0.31, 0, 11, stone),
    slab(0, 0.04, 1.5, 0.44, 11, 3, wood),
  ],
};
const placard: FurnitureAsset = {
  w: 0.8,
  d: 0.38,
  parts: [
    slab(0.1, 0.09, 0.6, 0.23, 0, 4, stone),
    slab(0.34, 0.13, 0.12, 0.11, 4, 20, deep),
    slab(0.06, 0.1, 0.68, 0.17, 24, 10, white),
    slab(0.14, 0.276, 0.51, 0.02, 27, 2, wood),
  ],
};
const canopy: FurnitureAsset = {
  w: 1.55,
  d: 0.84,
  parts: [
    slab(0.1, 0.18, 1.32, 0.61, 0, 20, deep),
    slab(0.05, 0.15, 1.41, 0.67, 20, 3, wood),
    ...[0.1, 1.34].map((x) => slab(x, 0.12, 0.1, 0.11, 0, 45, wine)),
    slab(0, 0, 1.55, 0.84, 45, 4, wine),
    slab(0.18, 0.84, 1.19, 0.025, 43, 2, gold),
  ],
};
function exhibit(
  detail: "ceramic" | "metal" | "pattern" | "model",
  displayCase = false,
): FurnitureAsset {
  const parts = [
    slab(0.11, 0.1, 0.95, 0.58, 0, 18, deep),
    slab(0.04, 0.05, 1.08, 0.71, 18, 4, stone),
  ];
  if (detail === "model")
    parts.push(
      slab(0.18, 0.17, 0.78, 0.48, 22, 4, stone),
      slab(0.24, 0.22, 0.66, 0.38, 26, 9, wine),
      slab(0.17, 0.15, 0.8, 0.51, 35, 3, tile),
      slab(0.29, 0.23, 0.56, 0.28, 38, 3, gold),
    );
  else if (detail === "ceramic")
    parts.push(
      slab(0.26, 0.27, 0.16, 0.17, 22, 2, clear),
      slab(0.22, 0.24, 0.24, 0.23, 24, 9, clear),
      slab(0.27, 0.29, 0.15, 0.13, 33, 5, clear),
      slab(0.65, 0.28, 0.21, 0.22, 22, 8, gold),
      slab(0.64, 0.26, 0.24, 0.25, 30, 3, gold),
    );
  else
    parts.push(
      ...[0.18, 0.49, 0.76].map((x, i) =>
        slab(
          x,
          0.26,
          0.18,
          0.24,
          22,
          6 - i,
          detail === "metal" ? [wood, stone, gold][i] : [deep, wine, white][i],
        ),
      ),
    );
  if (displayCase)
    parts.push(
      slab(0.08, 0.11, 1, 0.04, 22, 20, clear),
      ...[0.08, 1.02].map((x) => slab(x, 0.12, 0.05, 0.58, 22, 20, clear)),
      slab(0.1, 0.71, 0.96, 0.027, 41, 2, clear),
    );
  return { w: 1.16, d: 0.78, parts };
}
const planter: FurnitureAsset = {
  w: 0.83,
  d: 0.75,
  parts: [
    slab(0, 0, 0.83, 0.75, 0, 9, stone),
    slab(0.12, 0.1, 0.59, 0.53, 9, 11, green),
    slab(0.21, 0.18, 0.4, 0.35, 20, 8, green),
  ],
};
const assets: Record<string, FurnitureAsset> = {
  "palace-gate": gate(3.25, 1.48, true),
  "back-palace": gate(2.1, 0.98, false),
  "court-hall-west": hall(2.72, 2.2),
  "court-hall-east": hall(2.72, 2.2),
  "court-seat-west": seat,
  "court-seat-east": seat,
  "court-planter-west": planter,
  "court-planter-east": planter,
  lantern1: lantern,
  lantern2: lantern,
  "museum-guide": placard,
  "museum-tickets": canopy,
  "gallery-board": placard,
  "timeline-plaque": placard,
  "art-table": exhibit("pattern"),
  "display-cabinet": exhibit("ceramic", true),
  "group-meeting": placard,
  "photo-rules": placard,
  "ceramics-case": exhibit("ceramic", true),
  "materials-table": exhibit("metal"),
  "palace-model": exhibit("model"),
  "museum-shop": canopy,
  "pattern-plinth": exhibit("pattern"),
  "craft-demo": exhibit("metal"),
};

const originalFurniture = createFurnitureRenderer(
  "palace-court-v1-",
  assets,
  0x5c5045,
);
export const usesLayeredPalace = (id: string, search: string) =>
  id === "palace" && new URLSearchParams(search).get("palace") !== "legacy";

export function usesPalaceCartoon(id: string, search: string) {
  const flags = new URLSearchParams(search);
  return (
    usesLayeredPalace(id, search) &&
    flags.get("palaceArt") !== "original" &&
    (flags.get("palaceArt") === "cartoon" || useCartoonArt(flags))
  );
}
const cartoon = () =>
  usesPalaceCartoon("palace", globalThis.location?.search ?? "");

const porcelain = ["#f4ecda", "#ddd3bd", "#b8aa94"] as const;
const vermilion = ["#d9856d", "#ad594c", "#883e3b"] as const;
const copper = ["#f5d992", "#d6ac66", "#af7b43"] as const;
const glazedRoof = ["#f2c67c", "#ca924c", "#a9693d"] as const;
const jade = ["#78a193", "#537f72", "#3a6259"] as const;
const mahogany = ["#c59872", "#a77a59", "#80563f"] as const;
const glassCase = ["#e5f4ed", "#b6d3cb", "#84aca5"] as const;
const leaf = ["#9dbb78", "#799c66", "#547e52"] as const;

const materials = new Map([
  [stone, porcelain],
  [wine, vermilion],
  [gold, copper],
  [tile, glazedRoof],
  [deep, jade],
  [clear, glassCase],
  [wood, mahogany],
  [green, leaf],
] as ReadonlyArray<
  readonly [
    FurnitureAsset["parts"][number]["paint"],
    FurnitureAsset["parts"][number]["paint"],
  ]
>);
function warmFinish(base: FurnitureAsset): FurnitureAsset {
  return {
    ...base,
    parts: base.parts.map((part) => ({
      ...part,
      paint: materials.get(part.paint) ?? part.paint,
    })),
  };
}
function roofDetails(base: FurnitureAsset, gateStyle?: "large" | "return") {
  const display = warmFinish(base);
  const { w, d } = base;
  const top = gateStyle === "large" ? 86 : gateStyle === "return" ? 69 : 67;
  // Slim vertical seams on the top roof course, not painted onto the yard.
  for (let x = 0.53; x < w - 0.44; x += 0.16) {
    display.parts.push(slab(x, d * 0.32, 0.021, d * 0.14, top, 1, copper));
  }
  if (gateStyle) {
    const line = gateStyle === "large" ? 54 : 36;
    for (const x of [0.25, w - 0.32]) {
      display.parts.push(
        slab(x - 0.03, d - 0.16, 0.13, 0.055, line - 0.7, 4, jade),
        slab(x - 0.01, d - 0.104, 0.09, 0.024, line, 1.6, copper),
      );
    }
  }
  return display;
}

const tinted = Object.fromEntries(
  Object.entries(assets).map(([id, asset]) => [id, warmFinish(asset)]),
) as Record<string, FurnitureAsset>;
tinted["palace-gate"] = roofDetails(assets["palace-gate"], "large");
tinted["back-palace"] = roofDetails(assets["back-palace"], "return");
for (const id of ["court-hall-west", "court-hall-east"]) {
  tinted[id] = roofDetails(assets[id]);
}
for (const id of ["lantern1", "lantern2"]) {
  tinted[id].parts.push(
    slab(0.144, 0.39, 0.21, 0.012, 38, 6, porcelain),
    ...[0.17, 0.32].map((x) => slab(x, 0.4, 0.016, 0.012, 36, 10, mahogany)),
  );
}
// Thin framing implies the clear glass: an opaque projected pane would hide the ceramics.
tinted["display-cabinet"] = {
  ...assets["display-cabinet"],
  parts: [
    ...warmFinish(exhibit("ceramic")).parts.slice(0, 3),
    slab(0.09, 0.12, 0.98, 0.48, 22, 1.8, porcelain),
    slab(0.29, 0.29, 0.23, 0.2, 23.8, 2, jade),
    slab(0.25, 0.26, 0.31, 0.26, 25.8, 5.3, jade),
    slab(0.285, 0.29, 0.24, 0.2, 31.1, 4, jade),
    slab(0.345, 0.333, 0.12, 0.11, 35.1, 3.7, jade),
    slab(0.325, 0.314, 0.16, 0.15, 38.8, 1.4, jade),
    slab(0.713, 0.33, 0.16, 0.13, 23.8, 2, porcelain),
    slab(0.66, 0.28, 0.27, 0.23, 25.8, 2.5, porcelain),
    slab(0.63, 0.253, 0.33, 0.28, 28.3, 1.3, copper),
    ...[
      [0.08, 0.12],
      [1.02, 0.12],
      [0.08, 0.68],
      [1.02, 0.68],
    ].map(([x, y]) => slab(x, y, 0.045, 0.04, 22, 20, glassCase)),
    ...[0.122, 0.68].map((y) =>
      slab(0.081, y, 0.984, 0.04, 42, 1.4, glassCase),
    ),
    slab(0.89, 0.633, 0.13, 0.072, 22, 1.6, copper),
  ],
};
const cartoonFurniture = createFurnitureRenderer(
  "palace-court-cartoon-v1-",
  tinted,
  0x6a5744,
);
export const palaceFurniture: typeof originalFurniture = {
  size: originalFurniture.size,
  image(scene, id, point, lift) {
    return (
      (cartoon() && cartoonFurniture.image(scene, id, point, lift)) ||
      originalFurniture.image(scene, id, point, lift)
    );
  },
  contact(scene, id, point) {
    if (cartoon()) cartoonFurniture.contact(scene, id, point);
    else originalFurniture.contact(scene, id, point);
  },
};
export const palaceCartoonFootprint = cartoonFurniture.size;

const returnPoint = { x: 7.9, y: 11.86 };
const positions: Record<string, Point> = {
  "palace-gate": { x: 7.9, y: 1.87 },
  "back-palace": { x: 7.9, y: 12.8 },
  lantern1: { x: 6.13, y: 4.05 },
  lantern2: { x: 9.67, y: 4.05 },
  xu: { x: 10.05, y: 6.16 },
  "museum-guide": { x: 11.28, y: 5.75 },
  "museum-tickets": { x: 12.75, y: 4.75 },
  "gallery-board": { x: 3.9, y: 5.25 },
  "timeline-plaque": { x: 4.55, y: 4.0 },
  "art-table": { x: 12.65, y: 7.1 },
  "display-cabinet": { x: 3.45, y: 7.45 },
  "group-meeting": { x: 10.25, y: 10.85 },
  "photo-rules": { x: 12.7, y: 11.15 },
  "ceramics-case": { x: 4.72, y: 8.9 },
  "materials-table": { x: 11.75, y: 8.78 },
  "palace-model": { x: 10.4, y: 4.0 },
  "museum-shop": { x: 3.22, y: 11.15 },
  "pattern-plinth": { x: 4.5, y: 6.65 },
  "craft-demo": { x: 4.82, y: 10.65 },
};
const fixtures = [
  { id: "court-hall-west", x: 2.7, y: 2.42 },
  { id: "court-hall-east", x: 13.3, y: 2.42 },
  { id: "court-seat-west", x: 2.65, y: 9.18 },
  { id: "court-seat-east", x: 13.75, y: 9.2 },
  { id: "court-planter-west", x: 2.08, y: 5.55 },
  { id: "court-planter-east", x: 13.95, y: 5.55 },
];
const precinct = { left: 1.25, top: 3.45, right: 14.65, bottom: 12.72 };
const gateForecourt = { left: 6.92, top: 2.62, right: 8.88, bottom: 3.9 };

export function palaceCourtyard(base: World): World {
  if (base.id !== "palace") return base;
  const entities = [
    ...base.entities.map((e) => ({ ...e, ...positions[e.id] })),
    ...fixtures.map((f) => ({ ...f, kind: "building" as const })),
  ];
  const world = spatialNavigation(
    { ...base, entities },
    [precinct, gateForecourt],
    Object.fromEntries(
      entities.flatMap((e) => {
        const size = palaceFurniture.size(e.id);
        return size ? [[e.id, size] as const] : [];
      }),
    ),
  );
  const navigation = world.navigation!;
  return {
    ...world,
    navigation: {
      ...navigation,
      approaches: { ...navigation.approaches, "back-palace": returnPoint },
    },
  };
}
export function palaceArrival(
  from: string,
  portal: string,
  target: string,
  search: string,
) {
  if (
    from === "beihai" &&
    portal === "go-palace" &&
    usesLayeredPalace(target, search)
  )
    return { ...returnPoint };
}
const cartoonCourtyardTones: Partial<Record<number, number>> = {
  0x9daba0: 0xb9c3ae,
  0xaaa18d: 0xbdaa92,
  0xb5aa95: 0xc9b99e,
  0xd0c8b6: 0xe1d7c1,
  0xc7beac: 0xdad0ba,
  0xcec4af: 0xddd1b8,
  0xe0d7c4: 0xf2e5cd,
  0xc5bbaa: 0xd6c7af,
  0xb3ad9c: 0xc5baa2,
  0xbab4a4: 0xc9c0a9,
  0xaaa38f: 0xb5a68a,
  0xbcb29e: 0xcdbca4,
};

export function paintPalaceCourtyard(scene: Phaser.Scene, world: World) {
  const variant = usesPalaceCartoon(
    world.id,
    globalThis.location?.search ?? "",
  );
  if (variant) {
    scene.game.canvas.dataset.palaceArt = "cartoon";
    scene.events.once("shutdown", () => {
      delete scene.game.canvas.dataset.palaceArt;
    });
  } else delete scene.game.canvas.dataset.palaceArt;
  const g = scene.add.graphics().setDepth(-23);
  const rect = (x: number, y: number, w: number, h: number, color: number) => {
    const tone = (variant ? cartoonCourtyardTones[color] : undefined) ?? color;
    g.fillStyle(tone, 1).fillPoints(
      [
        { x, y },
        { x: x + w, y },
        { x: x + w, y: y + h },
        { x, y: y + h },
      ].map(layerProject),
      true,
    );
  };
  rect(0, 0, world.width, world.height, 0x9daba0);
  rect(0.95, 0.5, 14.0, 12.6, 0xaaa18d);
  rect(1.0, 0.73, 13.95, 3.0, 0xb5aa95);
  for (let j = 0; j < 17; j++)
    for (let i = 0; i < 18; i++) {
      const x = precinct.left + i * 0.745,
        y = precinct.top + j * 0.54;
      rect(
        x,
        y,
        0.727,
        0.523,
        (i + j) % 3 === 0 ? 0xd0c8b6 : (i + j) % 3 === 1 ? 0xc7beac : 0xcec4af,
      );
    }
  rect(6.74, 2.57, 2.32, 10.7, 0xe0d7c4);
  for (let i = 0; i < 24; i++)
    rect(6.78, 2.61 + i * 0.44, 2.24, 0.025, 0xc5bbaa);
  rect(1.36, 3.46, 0.13, 9.12, 0xb3ad9c);
  rect(14.4, 3.46, 0.13, 9.12, 0xb3ad9c);
  for (const x of [2.4, 10.55]) {
    rect(x, 6.18, 2.63, 3.22, 0xbab4a4);
    for (let j = 0; j < 5; j++) rect(x, 6.19 + j * 0.63, 2.63, 0.028, 0xaaa38f);
  }
  if (variant) {
    // Narrow border bands define the central stone route at ground level.
    for (const x of [6.76, 9.0]) rect(x, 3.14, 0.045, 9.53, 0xd1ba95);
  }
  for (const y of [2.51, 2.68, 2.85]) rect(6.44, y, 2.95, 0.1, 0xbcb29e);
}

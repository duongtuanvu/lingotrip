import { useCartoonArt } from "./visual-defaults.ts";
import type Phaser from "phaser";
import type { Point, World } from "../../../packages/core/world.ts";
import { layerProject } from "./layered-market.ts";
import { tutorialStationCartoonAssets } from "./tutorial-station-cartoon-assets.ts";
import { spatialNavigation } from "./market-navigation.ts";
import {
  createFurnitureRenderer,
  slab,
  type FurnitureAsset,
} from "./projected-furniture.ts";

const steel = ["#e6e8dc", "#b7c5c8", "#8ba1ad"] as const;
const blue = ["#79b7bf", "#538993", "#376473"] as const;
const glass = ["#cce7e7", "#99c4ca", "#648e99"] as const;
const green = ["#88c8a4", "#519b7a", "#3b765f"] as const;
const navy = ["#587280", "#385865", "#2e4855"] as const;
const gold = ["#f8d48d", "#deb075", "#a57855"] as const;

function wallBoard(
  w: number,
  paint: typeof steel | readonly [string, string, string] = navy,
): FurnitureAsset {
  return {
    w,
    d: 0.26,
    parts: [
      slab(0, 0, w, 0.22, 0, 46, steel),
      slab(0.08, 0.21, w - 0.16, 0.04, 22, 21, paint),
      ...[0, 1, 2].map((i) =>
        slab(
          0.16,
          0.25,
          (w - 0.25) * (0.62 + i * 0.09),
          0.025,
          26 + i * 5,
          1.5,
          i === 2 ? gold : steel,
        ),
      ),
    ],
  };
}
function card(paint: typeof blue | typeof green): FurnitureAsset {
  return {
    w: 0.78,
    d: 0.46,
    parts: [
      slab(0.1, 0.05, 0.58, 0.36, 0, 5, navy),
      slab(0.28, 0.13, 0.22, 0.2, 5, 18, steel),
      slab(0.04, 0.05, 0.7, 0.35, 23, 4, paint),
      slab(0.1, 0.11, 0.58, 0.23, 27, 2, steel),
      slab(0.17, 0.22, 0.3, 0.025, 29, 1.4, paint),
    ],
  };
}
function doorway(paint: typeof blue | typeof green): FurnitureAsset {
  return {
    w: 1.54,
    d: 0.51,
    parts: [
      slab(0, 0, 0.2, 0.51, 0, 51, steel),
      slab(1.34, 0, 0.2, 0.51, 0, 51, steel),
      slab(0, 0, 1.54, 0.51, 51, 9, paint),
      slab(0.21, 0.47, 1.12, 0.045, 54, 3, steel),
      slab(0.04, 0.44, 0.11, 0.07, 12, 27, glass),
      slab(1.38, 0.44, 0.11, 0.07, 12, 27, glass),
    ],
  };
}
const bench: FurnitureAsset = {
  w: 1.42,
  d: 0.54,
  parts: [
    slab(0.14, 0.08, 0.16, 0.38, 0, 13, navy),
    slab(1.1, 0.08, 0.16, 0.38, 0, 13, navy),
    slab(0, 0.02, 1.42, 0.51, 13, 4, blue),
    slab(0, 0, 1.42, 0.13, 17, 12, blue),
  ],
};
const assets: Record<string, FurnitureAsset> = {
  "rail-ticket-window": {
    w: 1.74,
    d: 0.76,
    parts: [
      slab(0, 0, 1.74, 0.76, 0, 26, blue),
      slab(0, 0, 1.74, 0.76, 26, 5, steel),
      slab(0.04, 0.02, 0.1, 0.16, 31, 28, navy),
      slab(1.6, 0.02, 0.1, 0.16, 31, 28, navy),
      slab(0.14, 0.045, 1.46, 0.085, 42, 17, glass),
      slab(0, 0, 1.74, 0.19, 59, 7, navy),
      slab(0.93, 0.29, 0.3, 0.22, 31, 6, gold),
    ],
  },
  "map-board": wallBoard(1.22, ["#80aaa9", "#638b8b", "#527578"]),
  "departure-clock": wallBoard(1.25),
  "time-notice": wallBoard(1.05),
  "train-facts": wallBoard(1.04),
  "high-speed-panel": wallBoard(1.18),
  "carriage-card": card(blue),
  "sleeper-card": card(green),
  "wait-room": doorway(blue),
  exit: doorway(blue),
  "beijing-departure": doorway(green),
  platform: {
    w: 2.18,
    d: 1.28,
    parts: [
      slab(0, 0, 2.18, 1.28, 0, 5, steel),
      slab(0, 0.91, 2.18, 0.3, 5, 35, blue),
      slab(0.07, 1.19, 2.04, 0.025, 30, 8, glass),
      slab(0, 0.91, 2.18, 0.37, 40, 4, navy),
    ],
  },
  "fence-st": {
    w: 1.67,
    d: 0.23,
    parts: [
      slab(0, 0.06, 1.67, 0.13, 0, 7, steel),
      slab(0, 0.1, 0.12, 0.1, 7, 17, steel),
      slab(1.55, 0.1, 0.12, 0.1, 7, 17, steel),
      slab(0, 0.08, 1.67, 0.14, 24, 3, navy),
    ],
  },
  "tree-station": {
    w: 0.6,
    d: 0.55,
    parts: [
      slab(0, 0, 0.6, 0.55, 0, 10, steel),
      slab(0.04, 0.05, 0.52, 0.45, 10, 2, navy),
      slab(0.22, 0.17, 0.14, 0.2, 12, 17, gold),
      slab(0.08, 0.07, 0.46, 0.4, 24, 11, green),
      slab(0.14, 0.12, 0.35, 0.33, 35, 7, green),
      slab(0.21, 0.19, 0.2, 0.17, 42, 4, green),
    ],
  },
  "lamp-station": {
    w: 0.3,
    d: 0.3,
    parts: [
      slab(0, 0, 0.3, 0.3, 0, 4, navy),
      slab(0.1, 0.1, 0.1, 0.1, 4, 36, steel),
      slab(0.04, 0.03, 0.22, 0.23, 40, 3, gold),
      slab(0, 0, 0.3, 0.3, 43, 3, navy),
    ],
  },
  "station-seating-a": bench,
  "station-seating-b": bench,
};
const standardFurniture = createFurnitureRenderer(
  "tutorial-station-v1-",
  assets,
  0x334c59,
);
export const usesLayeredTutorialStation = (id: string, query: string) =>
  id === "station" &&
  new URLSearchParams(query).get("tutorialStation") !== "legacy";
export function usesTutorialStationCartoon(id: string, search: string) {
  if (!usesLayeredTutorialStation(id, search)) return false;
  const params = new URLSearchParams(search);
  const local = params.get("tutorialStationArt");
  return local === "cartoon" || (local !== "original" && useCartoonArt(params));
}

const cartoonFurniture = createFurnitureRenderer(
  "tutorial-station-cartoon-v1-",
  tutorialStationCartoonAssets,
  0x586561,
);
const cartoonScenes = new WeakSet<Phaser.Scene>();

export const tutorialStationFurniture: typeof standardFurniture = {
  size: standardFurniture.size,
  image: (scene, id, at, lift) =>
    (cartoonScenes.has(scene)
      ? cartoonFurniture.image(scene, id, at, lift)
      : undefined) ?? standardFurniture.image(scene, id, at, lift),
  contact: (scene, id, at) => {
    if (cartoonScenes.has(scene) && cartoonFurniture.size(id)) {
      cartoonFurniture.contact(scene, id, at);
    } else {
      standardFurniture.contact(scene, id, at);
    }
  },
};

export const tutorialStationEntry = { x: 2.1, y: 7.55 };

export function tutorialStationArrival(
  from: string,
  portal: string,
  to: string,
  query: string,
) {
  if (
    from === "courtyard" &&
    portal === "station-door" &&
    usesLayeredTutorialStation(to, query)
  )
    return { ...tutorialStationEntry };
}

const coords: Record<string, Point> = {
  "rail-ticket-window": { x: 2.65, y: 2.22 },
  host: { x: 2.61, y: 3.59 },
  "map-board": { x: 1.28, y: 2.0 },
  "departure-clock": { x: 4.2, y: 2.0 },
  "time-notice": { x: 5.55, y: 2.0 },
  "wait-room": { x: 6.96, y: 2.2 },
  "train-facts": { x: 8.27, y: 2.0 },
  "high-speed-panel": { x: 9.56, y: 2.0 },
  "carriage-card": { x: 8.64, y: 5.05 },
  "sleeper-card": { x: 9.65, y: 5.05 },
  platform: { x: 6.7, y: 0.76 },
  "fence-st": { x: 4.25, y: 1.63 },
  "tree-station": { x: 10.04, y: 3.71 },
  "lamp-station": { x: 0.83, y: 3.71 },
  exit: { x: 2.1, y: 8.6 },
  "beijing-departure": { x: 8.7, y: 8.6 },
};
export function tutorialStation(base: World): World {
  const entities = [
    ...base.entities.map((e) => ({ ...e, ...coords[e.id] })),
    ...[
      ["a", 6.27],
      ["b", 8.05],
    ].map(([id, x]) => ({
      id: "station-seating-" + id,
      kind: "building" as const,
      x: Number(x),
      y: 3.74,
    })),
  ];
  return spatialNavigation(
    { ...base, entities, spawn: { ...tutorialStationEntry } },
    [{ left: 0.63, top: 1.87, right: 10.38, bottom: 9.34 }],
    Object.fromEntries(
      entities.flatMap((e) => {
        const size = tutorialStationFurniture.size(e.id);
        return size && e.kind !== "portal" ? [[e.id, size] as const] : [];
      }),
    ),
  );
}

export function paintTutorialStation(
  scene: Phaser.Scene,
  world: World,
  search = globalThis.location?.search ?? "",
) {
  const cartoon = usesTutorialStationCartoon(world.id, search);
  if (cartoon) {
    cartoonScenes.add(scene);
    scene.game.canvas.dataset.tutorialStationArt = "cartoon";
    scene.events.once("shutdown", () => {
      cartoonScenes.delete(scene);
      delete scene.game.canvas.dataset.tutorialStationArt;
    });
  } else {
    cartoonScenes.delete(scene);
  }
  const g = scene.add.graphics().setDepth(-20);
  const rect = (
    x: number,
    y: number,
    w: number,
    d: number,
    color: number,
    edge?: number,
  ) => {
    const p = [
      { x, y },
      { x: x + w, y },
      { x: x + w, y: y + d },
      { x, y: y + d },
    ].map(layerProject);
    g.fillStyle(color).fillPoints(p, true);
    if (edge !== undefined) g.lineStyle(0.65, edge, 0.5).strokePoints(p, true);
  };
  rect(0, 0, world.width, 1.88, cartoon ? 0x4e6575 : 0x455a65);
  for (let x = 0; x < world.width; x += 0.52)
    rect(x, 0.42, 0.14, 1.12, 0x637983);
  rect(0, 0.63, world.width, 0.045, 0xaabec0);
  rect(0, 1.3, world.width, 0.045, 0xaabec0);
  for (let y = 1.88; y < 9.34; y += 0.83)
    for (let x = 0.63; x < 10.38; x += 0.975)
      rect(
        x,
        y,
        Math.min(0.975, 10.38 - x),
        Math.min(0.83, 9.34 - y),
        cartoon
          ? [0xf4e8d3, 0xeedec7, 0xf0e3cf, 0xf8edda][
              (Math.round(x * 11) ^ Math.round(y * 7)) & 3
            ]
          : Math.round(x / 0.975 + y / 0.83) % 2
            ? 0xe7e4db
            : 0xe0e5de,
        cartoon ? 0xb9a994 : 0x8fa4a5,
      );
  rect(0.63, 1.73, 9.75, 0.15, 0xcba565);
  rect(0.63, 3.05, 3.45, 1.48, 0xb4cbc6, 0x829e9b);
  rect(5.74, 3.13, 3.1, 1.08, 0xc3d4d0, 0x92adaa);
  rect(8.04, 4.61, 2.34, 1.15, 0xd9cbb9, 0xbaa794);
  rect(1.33, 8.2, 1.54, 1.14, cartoon ? 0xb5c9d7 : 0xafc9cb);
  rect(7.93, 8.2, 1.54, 1.14, cartoon ? 0xe4b8a0 : 0x9cc6af);
  if (cartoon) {
    for (let x = 0.72; x < 10.25; x += 0.24)
      rect(x, 1.77, 0.056, 0.046, 0xf4dc9b);
  }
  // An accessible spine marks the connection from entry to the departure portal.
  rect(1.33, 6.7, 8.14, 0.13, 0xb78f4d);
  rect(1.33, 6.7, 0.13, 1.5, 0xb78f4d);
  rect(9.34, 6.7, 0.13, 1.5, 0xb78f4d);
  rect(0.47, 1.88, 0.16, 7.46, 0x718e93);
  rect(10.38, 1.88, 0.16, 7.46, 0x718e93);
}

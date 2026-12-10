import { useCartoonArt } from "./visual-defaults.ts";
import type Phaser from "phaser";
import {
  canStand,
  distance,
  route,
  type Entity,
  type NavigationRect,
  type Point,
  type World,
} from "../../../packages/core/world.ts";
import { stationTrainCartoonAssets } from "./station-train-cartoon-assets.ts";
import { layerProject } from "./layered-market.ts";
import {
  createFurnitureRenderer,
  slab,
  type FurnitureAsset,
} from "./projected-furniture.ts";

export const stationTrainIds = {
  platform: "dongzhimen",
  room: "dongzhimen-train-vestibule",
  board: "station-train-board",
  exit: "station-train-exit",
  transfer: "station-train-transfer",
  gate: "station-train-gate",
  bench: "station-train-bench",
} as const;

export const stationTrainBoardArt = { x: 8.19, y: 2.405 } as const;
const carriageDoor = stationTrainBoardArt;
// Use the platform end of the visual connector as the actionable threshold:
// the nearer thin gap by the carriage is not reachable on the station's route grid.
const platformDoor = { x: carriageDoor.x, y: 3.365 };
const platformApproach = { x: platformDoor.x, y: 4.1 };
const platformReturn = { x: platformDoor.x, y: 4.45 };

const steel = ["#d1e3e9", "#a3bac4", "#547383"] as const;
const teal = ["#91cdbf", "#468c86", "#285a61"] as const;
const glass = ["#b7dfec", "#6497a6", "#416374"] as const;
const dark = ["#415665", "#334756", "#213341"] as const;
const amber = ["#ffda87", "#d5a954", "#935727"] as const;

/** The boarded train remains stationary. Each exterior opening has a sill,
 * two metal jambs, a dark recess and a door-status strip. */
const frame: FurnitureAsset = {
  w: 1.14,
  d: 0.26,
  parts: [
    slab(0.03, 0.02, 1.08, 0.13, 2, 46, dark),
    slab(0, 0.07, 0.13, 0.19, 0, 47, steel),
    slab(1.01, 0.07, 0.13, 0.19, 0, 47, steel),
    slab(0, 0.07, 1.14, 0.19, 46, 7, steel),
    slab(0.29, 0.246, 0.56, 0.014, 49, 2, teal),
    slab(0.06, 0.12, 1.02, 0.12, 0, 3, amber),
  ],
};
const assets: Record<string, FurnitureAsset> = {
  [stationTrainIds.board]: frame,
  [stationTrainIds.exit]: frame,
  [stationTrainIds.transfer]: {
    w: 0.42,
    d: 0.48,
    parts: [
      slab(0.12, 0.06, 0.17, 0.1, 0, 32, steel),
      slab(0.01, 0.16, 0.4, 0.1, 27, 14, teal),
      slab(0.06, 0.25, 0.29, 0.02, 34, 2, steel),
    ],
  },
  [stationTrainIds.gate]: {
    w: 4.3,
    d: 0.25,
    parts: [
      slab(0.03, 0.04, 4.24, 0.12, 0, 35, steel),
      slab(0.18, 0.17, 3.94, 0.025, 12, 21, glass),
      slab(1.97, 0.17, 0.36, 0.05, 0, 36, steel),
      slab(1.54, 0.2, 1.22, 0.015, 7, 3, amber),
    ],
  },
  [stationTrainIds.bench]: {
    w: 0.62,
    d: 1.45,
    parts: [
      slab(0.02, 0.02, 0.58, 1.41, 0, 8, steel),
      slab(0.02, 0.03, 0.58, 1.39, 8, 6, teal),
      slab(0.02, 0.03, 0.13, 1.39, 14, 13, teal),
    ],
  },
};

const standardFurniture = createFurnitureRenderer(
  "station-train-vestibule-v1-",
  assets,
  0x385164,
);

export function usesTrainVestibuleCartoon(id: string, search: string) {
  if (id !== stationTrainIds.room) return false;
  const params = new URLSearchParams(search);
  const local = params.get("trainArt");
  return local === "cartoon" || (local !== "original" && useCartoonArt(params));
}

const cartoonFurniture = createFurnitureRenderer(
  "station-train-vestibule-cartoon-v1-",
  stationTrainCartoonAssets,
  0x52645d,
);
const cartoonScenes = new WeakSet<Phaser.Scene>();

export const stationTrainFurniture: typeof standardFurniture = {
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

/** Add only the opted-in layered station entrance. Legacy maps, old lesson
 * entities, all old portals, footprints and walkable regions stay intact. */
export const stationTrainBoardPortal: Entity = {
  ...platformDoor,
  id: stationTrainIds.board,
  kind: "portal",
  target: stationTrainIds.room,
  label: "Lên toa tàu",
};
export function withStationTrainBoarding(platform: World): World {
  if (
    platform.id !== stationTrainIds.platform ||
    !platform.navigation ||
    platform.entities.some((entity) => entity.id === stationTrainIds.board) ||
    !canStand(platform, platformApproach) ||
    !canStand(platform, platformReturn)
  )
    return platform;
  const last = route(platform, platform.spawn, platformApproach, 0.11).at(-1);
  if (!last || distance(last, platformApproach) > 0.18) return platform;

  return {
    ...platform,
    entities: [...platform.entities, { ...stationTrainBoardPortal }],
    navigation: {
      ...platform.navigation,
      approaches: {
        ...platform.navigation.approaches,
        [stationTrainIds.board]: { ...platformApproach },
      },
    },
  };
}

/** The platform connection is the only exit; a sealed gate visibly marks the
 * far end. This local layout does not simulate train travel. */
export function stationTrainVestibule(base: World): World {
  if (base.id !== stationTrainIds.room) return base;
  const footprintIds = [
    stationTrainIds.transfer,
    stationTrainIds.gate,
    stationTrainIds.bench,
  ];
  const footprints = Object.fromEntries(
    footprintIds.map((id) => {
      const center = base.entities.find((entity) => entity.id === id);
      const size = stationTrainFurniture.size(id);
      if (!center || !size)
        throw new Error("Missing authored train vestibule footprint: " + id);
      return [
        id,
        {
          left: center.x - size.halfX,
          right: center.x + size.halfX,
          top: center.y - size.halfY,
          bottom: center.y + size.halfY,
        },
      ];
    }),
  );
  return {
    ...base,
    navigation: {
      walkable: [{ left: 1.53, right: 5.47, top: 1.44, bottom: 5.06 }],
      footprints,
      approaches: {
        [stationTrainIds.exit]: { x: 3.5, y: 4.75 },
        [stationTrainIds.transfer]: { x: 4.51, y: 2.8 },
        [stationTrainIds.gate]: { x: 3.5, y: 2.02 },
      },
    },
  };
}

/** Use only for these two exact directed links, leaving all other arrival and
 * fallback policies to their existing owners. */
export function stationTrainArrival(
  from: string,
  portal: string,
  destination: World,
): Point | undefined {
  if (
    from === stationTrainIds.platform &&
    portal === stationTrainIds.board &&
    destination.id === stationTrainIds.room
  )
    return { ...destination.spawn };
  if (
    from === stationTrainIds.room &&
    portal === stationTrainIds.exit &&
    destination.id === stationTrainIds.platform
  )
    return { ...platformReturn };
  return undefined;
}

const polygon = (box: NavigationRect) =>
  [
    { x: box.left, y: box.top },
    { x: box.right, y: box.top },
    { x: box.right, y: box.bottom },
    { x: box.left, y: box.bottom },
  ].map(layerProject);

/** A painted threshold connector is visual only: it cannot make tracks walkable. */
export function paintStationTrainThreshold(scene: Phaser.Scene) {
  const g = scene.add.graphics().setDepth(-19);
  const nearEdge = (x: number, z: number) => {
    const p = layerProject({ x, y: carriageDoor.y });
    return { x: p.x, y: p.y - z };
  };
  const face = scene.add
    .graphics()
    .setDepth(layerProject(carriageDoor).y + 0.1);
  const aperture = (
    left: number,
    right: number,
    low: number,
    high: number,
    ink: number,
  ) =>
    face
      .fillStyle(ink)
      .fillPoints(
        [
          nearEdge(left, low),
          nearEdge(right, low),
          nearEdge(right, high),
          nearEdge(left, high),
        ],
        true,
      );
  aperture(7.77, 8.61, 1, 44, 0xa3bac4);
  aperture(7.9, 8.48, 4, 40, 0x213341);
  aperture(7.88, 8.5, 1, 4, 0xeec477);

  g.fillStyle(0x93aab3).fillPoints(
    polygon({ left: 7.78, right: 8.6, top: 2.42, bottom: 3.47 }),
    true,
  );
  for (const x of [7.78, 8.54]) {
    g.fillStyle(0xeec477).fillPoints(
      polygon({ left: x, right: x + 0.06, top: 2.42, bottom: 3.47 }),
      true,
    );
  }
}

export function paintStationTrainVestibule(
  scene: Phaser.Scene,
  world: World,
  search = globalThis.location?.search ?? "",
) {
  const cartoon = usesTrainVestibuleCartoon(world.id, search);
  if (cartoon) {
    cartoonScenes.add(scene);
    scene.game.canvas.dataset.trainArt = "cartoon";
    scene.events.once("shutdown", () => {
      cartoonScenes.delete(scene);
      delete scene.game.canvas.dataset.trainArt;
    });
  } else {
    cartoonScenes.delete(scene);
  }
  const g = scene.add.graphics().setDepth(-20);
  g.fillStyle(cartoon ? 0x72918e : 0x314553).fillPoints(
    polygon({
      left: 0.1,
      right: world.width - 0.1,
      top: 0.35,
      bottom: world.height - 0.24,
    }),
    true,
  );
  g.fillStyle(cartoon ? 0xc0d4c9 : 0x90a9b2).fillPoints(
    polygon({ left: 1.4, right: 5.6, top: 1.17, bottom: 5.45 }),
    true,
  );
  for (let y = 1.45; y < 5.05; y += 0.48) {
    g.fillStyle(cartoon ? 0xf6ebd8 : 0xbad1d5).fillPoints(
      polygon({
        left: 1.58,
        right: 5.42,
        top: y,
        bottom: Math.min(5.05, y + 0.42),
      }),
      true,
    );
  }
  if (cartoon) {
    // Flush strips distinguish the aisles from the cutaway metal sill.
    for (const x of [1.46, 5.42]) {
      g.fillStyle(0x91b7ae).fillPoints(
        polygon({ left: x, right: x + 0.11, top: 1.44, bottom: 5.09 }),
        true,
      );
    }
  }
  g.fillStyle(0xeec477).fillPoints(
    polygon({ left: 2.9, right: 4.1, top: 5.08, bottom: 5.31 }),
    true,
  );
}

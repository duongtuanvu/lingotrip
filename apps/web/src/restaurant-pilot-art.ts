import type Phaser from "phaser";
import type { Point } from "../../../packages/core/world.ts";

// Orthographic renders reprojected for the live restaurant's 31 × 22 basis.
// Origins are measured at world z=0 in the uncropped square, not the alpha edge.
const table = {
  name: "dining-stone-table",
  originY: 260.5056,
  size: 102.1486,
  frame: 384,
};
const chair = {
  name: "dining-oak-chair-south",
  originY: 275.4997,
  size: 71.0218,
  frame: 384,
};
const counter = {
  name: "dining-service-counter",
  originY: 259.6347,
  size: 91.1885,
  frame: 384,
};
// Higher density original render frames keep recognisable small props crisp.
const serviceArt: Readonly<
  Record<string, { name: string; originY: number; size: number; frame: number }>
> = {
  "hot-food-display": {
    name: "hot-food-case",
    originY: 387.9227,
    size: 87.2428,
    frame: 576,
  },
  "tea-cart": {
    name: "tea-kettle-cart",
    originY: 401.8244,
    size: 71.8986,
    frame: 576,
  },
  "bill-tray": {
    name: "pos-and-receipt",
    originY: 400.7246,
    size: 71.0218,
    frame: 576,
  },
  "rice-board": {
    name: "rice-cooker-station",
    originY: 408.7152,
    size: 69.2682,
    frame: 576,
  },
};
const key = (name: string) => `restaurant-pilot-${name}`;

export function loadRestaurantPilotArt(scene: Phaser.Scene) {
  for (const { name } of [table, chair, counter, ...Object.values(serviceArt)])
    if (!scene.textures.exists(key(name)))
      scene.load.image(key(name), `/art/restaurant-pilot/${name}.webp`);
}

export function restaurantPilotProp(
  scene: Phaser.Scene,
  entityId: string,
  foot: Point,
) {
  const art =
    entityId === "table1" || entityId === "table2"
      ? table
      : entityId === "restaurant-seat-1" || entityId === "restaurant-seat-2"
        ? chair
        : entityId === "pickup-tray"
          ? counter
          : serviceArt[entityId];
  if (!art || !scene.textures.exists(key(art.name))) return;

  // Existing collision / touch handles come from world geometry.
  // If the file could not be loaded, caller retains the projected solid prop.
  const size = art.size * (entityId === "table2" ? 0.978 : 1);
  return scene.add
    .image(foot.x, foot.y, key(art.name))
    .setDisplaySize(size, size)
    .setOrigin(0.5, art.originY / art.frame)
    .setDepth(foot.y);
}

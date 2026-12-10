import type Phaser from "phaser";
import type { Point } from "../../../packages/core/world.ts";

// Orthographic renders reprojected for the live restaurant's 31 × 22 basis.
// Origins are measured at world z=0 in the uncropped square, not the alpha edge.
const table = { name: "dining-stone-table", originY: 260.5056, size: 102.1486 };
const chair = {
  name: "dining-oak-chair-south",
  originY: 275.4997,
  size: 71.0218,
};
const counter = {
  name: "dining-service-counter",
  originY: 259.6347,
  size: 91.1885,
};
const key = (name: string) => `restaurant-pilot-${name}`;

export function loadRestaurantPilotArt(scene: Phaser.Scene) {
  for (const { name } of [table, chair, counter])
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
          : undefined;
  if (!art || !scene.textures.exists(key(art.name))) return;

  // Existing collision / touch handles come from world geometry.
  // If the file could not be loaded, caller retains the projected solid prop.
  const size = art.size * (entityId === "table2" ? 0.978 : 1);
  return scene.add
    .image(foot.x, foot.y, key(art.name))
    .setDisplaySize(size, size)
    .setOrigin(0.5, art.originY / 384)
    .setDepth(foot.y);
}

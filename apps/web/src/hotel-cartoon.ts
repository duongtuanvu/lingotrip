import { useCartoonArt } from "./visual-defaults.ts";
import type Phaser from "phaser";
import type { Point } from "../../../packages/core/world.ts";
import { hotelCartoonAtlas } from "./hotel-cartoon-atlas.ts";

export function usesHotelCartoon(search: string) {
  const query = new URLSearchParams(search);
  return (
    query.get("hotel") !== "legacy" &&
    (useCartoonArt(query) || query.get("visual-pilot") === "hotel-cartoon")
  );
}

const key = (id: string) => `hotel-cartoon:${id}`;

export function loadHotelCartoonArt(scene: Phaser.Scene) {
  for (const id of Object.keys(hotelCartoonAtlas))
    if (!scene.textures.exists(key(id)))
      scene.load.image(key(id), `/art/hotel-cartoon/${id}.webp`);
}

/** The reference origin is the measured projected world floor center, as in
 * the original hotel furniture. No footprints, hits, IDs or saves are moved. */
export function hotelCartoonImage(
  scene: Phaser.Scene,
  id: string,
  floor: Point,
) {
  if (!Object.hasOwn(hotelCartoonAtlas, id) || !scene.textures.exists(key(id)))
    return;
  const [u, v, w, h] = hotelCartoonAtlas[id as keyof typeof hotelCartoonAtlas];
  return scene.add
    .image(floor.x, floor.y, key(id))
    .setOrigin(u, v)
    .setDisplaySize(w, h)
    .setDepth(floor.y);
}

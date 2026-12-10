import { useCartoonArt } from "./visual-defaults.ts";
import type Phaser from "phaser";
import type { Point } from "../../../packages/core/world.ts";
import { londonCafeCartoonAtlas } from "./london-cafe-cartoon-atlas.ts";

export function usesLondonCafeCartoon(world: string, search: string) {
  const q = new URLSearchParams(search);
  return (
    world === "london-cafe" &&
    q.get("londonCafe") !== "legacy" &&
    useCartoonArt(q)
  );
}

const key = (id: string) => `london-cafe-cartoon:${id}`;

export function loadLondonCafeCartoonArt(scene: Phaser.Scene) {
  for (const id of Object.keys(londonCafeCartoonAtlas))
    if (!scene.textures.exists(key(id)))
      scene.load.image(key(id), `/art/london-cafe-cartoon/${id}.webp`);
}

/** Use the projected floor pivot, never the frame's centre or alpha edge. */
export function londonCafeCartoonImage(
  scene: Phaser.Scene,
  id: string,
  floor: Point,
) {
  if (
    !Object.hasOwn(londonCafeCartoonAtlas, id) ||
    !scene.textures.exists(key(id))
  )
    return;
  const [u, v, w, h] =
    londonCafeCartoonAtlas[id as keyof typeof londonCafeCartoonAtlas];
  return scene.add
    .image(floor.x, floor.y, key(id))
    .setOrigin(u, v)
    .setDisplaySize(w, h)
    .setDepth(floor.y);
}

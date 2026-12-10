import type Phaser from "phaser";
import type { Point } from "../../../packages/core/world.ts";
import { guestRoomCartoonAtlas } from "./guest-room-cartoon-atlas.ts";

export function usesGuestRoomCartoon(world: string, search: string) {
  return (
    world === "hotel-guest-room" &&
    new URLSearchParams(search).get("visual-style") === "cartoon"
  );
}

const key = (id: string) => `guest-room-cartoon:${id}`;

export function loadGuestRoomCartoonArt(scene: Phaser.Scene) {
  for (const id of Object.keys(guestRoomCartoonAtlas))
    if (!scene.textures.exists(key(id)))
      scene.load.image(key(id), `/art/guest-room-cartoon/${id}.webp`);
}

export function guestRoomCartoonImage(
  scene: Phaser.Scene,
  id: string,
  floor: Point,
) {
  if (
    !Object.hasOwn(guestRoomCartoonAtlas, id) ||
    !scene.textures.exists(key(id))
  )
    return;
  const [u, v, width, height] =
    guestRoomCartoonAtlas[id as keyof typeof guestRoomCartoonAtlas];
  return scene.add
    .image(floor.x, floor.y, key(id))
    .setOrigin(u, v)
    .setDisplaySize(width, height)
    .setDepth(floor.y);
}

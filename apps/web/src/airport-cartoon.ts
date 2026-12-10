import { useCartoonArt } from "./visual-defaults.ts";
import type Phaser from "phaser";
import type { Point } from "../../../packages/core/world.ts";
import { airportCartoonAtlas } from "./airport-cartoon-atlas.ts";

export function usesAirportCartoon(world: string, search: string) {
  const q = new URLSearchParams(search);
  return (
    world === "pek-arrivals" &&
    q.get("airport") !== "legacy" &&
    useCartoonArt(q)
  );
}

export const airportCartoonFixtures = {
  carousel: "reclaim-belt",
  "reclaim-belt-2": "reclaim-belt",
  "carry-on-stand": "luggage-trolley",
  "trolley-parking-1": "luggage-trolley",
  "trolley-parking-2": "luggage-trolley",
  "bags-info": "baggage-display",
  "check-in-counter": "check-in-counter",
} as const satisfies Record<string, keyof typeof airportCartoonAtlas>;

const key = (name: string) => `airport-cartoon:${name}`;

export function loadAirportCartoonArt(scene: Phaser.Scene) {
  for (const id of Object.keys(airportCartoonAtlas))
    if (!scene.textures.exists(key(id)))
      scene.load.image(key(id), `/art/airport-cartoon/${id}.webp`);
}

/** Draw at the original floor pivot and depth. No interaction/nav state. */
export function airportCartoonImage(
  scene: Phaser.Scene,
  id: string,
  at: Point,
) {
  if (!Object.hasOwn(airportCartoonFixtures, id)) return;
  const name =
    airportCartoonFixtures[id as keyof typeof airportCartoonFixtures];
  const texture = key(name);
  if (!scene.textures.exists(texture)) return;
  const [u, v, w, h] = airportCartoonAtlas[name];
  return scene.add
    .image(at.x, at.y, texture)
    .setOrigin(u, v)
    .setDisplaySize(w, h)
    .setDepth(at.y);
}

import { worldById, worlds } from "./content.ts";
import { canStand, type Point } from "./world.ts";
export const avatars = ["player", "player-moss", "player-dusk"] as const;
export type Avatar = (typeof avatars)[number];
export type Profile = {
  version: 1;
  name: string;
  avatar: Avatar;
  world: string;
  position: Point;
  visited: string[];
  interactions: string[];
  settings: { reducedMotion: boolean; largeText: boolean; joystick: boolean };
};
export function fresh(): Profile {
  const w = worlds[0];
  return {
    version: 1,
    name: "Lữ khách",
    avatar: "player",
    world: w.id,
    position: { ...w.spawn },
    visited: [w.id],
    interactions: [],
    settings: { reducedMotion: false, largeText: false, joystick: true },
  };
}
const validName = /^[\p{L}\p{M}\p{N} .‘’'-]{2,28}$/u;
export const cleanName = (n: string) =>
  n.normalize("NFC").trim().replace(/ +/g, " ");
export function readProfile(input: unknown): Profile | null {
  if (!input || typeof input !== "object") return null;
  const p = input as Partial<Profile>,
    w = typeof p.world === "string" ? worldById.get(p.world) : null;
  if (
    p.version !== 1 ||
    !w ||
    !p.position ||
    !Number.isFinite(p.position.x) ||
    !Number.isFinite(p.position.y) ||
    !canStand(w, p.position) ||
    !p.settings ||
    typeof p.name !== "string" ||
    !validName.test(cleanName(p.name)) ||
    !p.avatar ||
    !avatars.includes(p.avatar) ||
    !Array.isArray(p.visited) ||
    p.visited.length > worlds.length ||
    p.visited.some((v) => !worldById.has(v)) ||
    !Array.isArray(p.interactions) ||
    p.interactions.length > 120 ||
    p.interactions.some(
      (v) => typeof v !== "string" || !/^[a-z0-9-]{1,75}$/.test(v),
    ) ||
    !["reducedMotion", "largeText", "joystick"].every(
      (k) => typeof p.settings?.[k as keyof Profile["settings"]] === "boolean",
    )
  )
    return null;
  return {
    version: 1,
    name: cleanName(p.name),
    avatar: p.avatar,
    world: w.id,
    position: { x: p.position.x, y: p.position.y },
    visited: [...new Set([...p.visited, w.id])],
    interactions: [...new Set(p.interactions)],
    settings: {
      reducedMotion: p.settings.reducedMotion,
      largeText: p.settings.largeText,
      joystick: p.settings.joystick,
    },
  };
}
export const featureFlags = Object.freeze({
  ai: false,
  publicSocial: false,
  cloudSync: false,
});

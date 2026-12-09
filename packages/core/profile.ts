import { journeyStart, isBeijingWorld, worldById, worlds } from "./content.ts";
import { canStand, type Point, type World } from "./world.ts";
export const avatars = [
  "player",
  "player-moss",
  "player-dusk",
  "traveler-male",
  "traveler-female",
] as const;
export type Avatar = (typeof avatars)[number];
export type Profile = {
  version: 1;
  journey?: { wallet: number; passport: true; bag: true };
  name: string;
  avatar: Avatar;
  world: string;
  position: Point;
  visited: string[];
  interactions: string[];
  settings: { reducedMotion: boolean; largeText: boolean };
};
export function fresh(start = journeyStart.id): Profile {
  const w = worldById.get(start) ?? journeyStart;
  return {
    version: 1,
    ...(isBeijingWorld(w.id) ? { journey: starterKit() } : {}),
    name: "Lữ khách",
    avatar: "traveler-female",
    world: w.id,
    position: { ...w.spawn },
    visited: [w.id],
    interactions: [],
    settings: { reducedMotion: false, largeText: false },
  };
}
export function starterKit(): NonNullable<Profile["journey"]> {
  return { wallet: 300, passport: true, bag: true };
}
const validKit = (kit: NonNullable<Profile["journey"]>) =>
  kit &&
  kit.passport === true &&
  kit.bag === true &&
  Number.isSafeInteger(kit.wallet) &&
  kit.wallet >= 0 &&
  kit.wallet <= 100000;
const validName = /^[\p{L}\p{M}\p{N} .‘’'-]{2,28}$/u;
export const cleanName = (n: string) =>
  n.normalize("NFC").trim().replace(/ +/g, " ");
// The browser's saved interaction list grows as the journey expands. Never
// reject an otherwise intact local profile just because of the history length.
// The sync API separately limits bytes before it calls this shared reader.
export function readProfile(
  input: unknown,
  resolvePosition: (world: World, point: Point) => Point | null = (
    world,
    point,
  ) => (canStand(world, point) ? point : null),
): Profile | null {
  if (!input || typeof input !== "object") return null;
  const p = input as Partial<Profile>,
    w = typeof p.world === "string" ? worldById.get(p.world) : null;
  if (
    p.version !== 1 ||
    !w ||
    !p.position ||
    !Number.isFinite(p.position.x) ||
    !Number.isFinite(p.position.y) ||
    !p.settings ||
    (p.journey !== undefined && !validKit(p.journey)) ||
    typeof p.name !== "string" ||
    !validName.test(cleanName(p.name)) ||
    !p.avatar ||
    !avatars.includes(p.avatar) ||
    !Array.isArray(p.visited) ||
    p.visited.length > worlds.length ||
    p.visited.some((v) => !worldById.has(v)) ||
    !Array.isArray(p.interactions) ||
    p.interactions.some(
      (v) => typeof v !== "string" || !/^[a-z0-9-]{1,75}$/.test(v),
    ) ||
    !["reducedMotion", "largeText"].every(
      (k) => typeof p.settings?.[k as keyof Profile["settings"]] === "boolean",
    )
  )
    return null;
  const position = resolvePosition(w, p.position);
  if (!position) return null;
  return {
    version: 1,
    ...(p.journey && isBeijingWorld(w.id)
      ? { journey: { wallet: p.journey.wallet, passport: true, bag: true } }
      : isBeijingWorld(w.id)
        ? { journey: starterKit() }
        : {}),
    name: cleanName(p.name),
    avatar: p.avatar,
    world: w.id,
    position: { x: position.x, y: position.y },
    visited: [...new Set([...p.visited, w.id])],
    interactions: [...new Set(p.interactions)],
    settings: {
      reducedMotion: p.settings.reducedMotion,
      largeText: p.settings.largeText,
    },
  };
}
export const featureFlags = Object.freeze({
  ai: false,
  publicSocial: false,
  cloudSync: false,
});

import type { Entity, Point } from "../../../../packages/core/world.ts";

// Every NPC is listed here, matching the approved 2D art, portraits and dialogue.
// Do not infer a look from an ID. npc-look.test.ts fails when one is missing.
const female: Readonly<Record<string, boolean>> = {
  // Beijing
  mei: true,
  zhang: true,
  liu: false,
  he: true,
  li: false,
  chen: true,
  wang: true,
  gao: true,
  sun: true,
  qiao: true,
  marta: true,
  xu: true,
  // Tutorial
  host: false,
  lan: true,
  // London
  ellie: true,
  sam: false,
  // Market staff and visitors
  "market-vegetable-attendant": false,
  "market-dry-goods-attendant": true,
  "market-seasonal-attendant": true,
  "market-greens-attendant": true,
  "market-aromatics-attendant": false,
  "dyn:market-helper": true,
  "dyn:market-attendant": true,
  // Life
  lin: true,
  "life-office-coworker": true,
  "life-bistro-host": true,
  "life-cafe-barista": false,
  "life-beihai-badminton-partner": true,
};

export const hasNpcLook = (id: string) => Object.hasOwn(female, id);
export const isFemaleNpc = (id: string) => female[id] ?? true;

// The 2D lobby paints the receptionist above a counter that touches the wall.
// In 3D, leave a staff lane behind the same footprint, clear of the monitor.
// Navigation is unchanged.
const staffSpots: Readonly<Record<string, Point>> = {
  "hotel/wang": { x: 3.95, y: 0.24 },
};
export const npcSpot = (world: string, npc: Entity): Point =>
  staffSpots[world + "/" + npc.id] ?? npc;

const staffedCounters: Readonly<Record<string, number>> = {
  "hotel/front-desk": 0.74,
};
export const staffedCounterDepth = (world: string, id: string) =>
  staffedCounters[world + "/" + id];

/** Clothes and hair for an NPC, shared by the 3D model and the dialogue portrait. */
const uniforms: Readonly<Record<string, string>> = {
  market: "retail",
  convenience: "retail",
  restaurant: "restaurant",
  hotel: "hospitality",
  "factory-quality-lab": "factory",
  "beijing-life-office": "office",
  "beijing-life-bistro": "restaurant",
  "beijing-life-cafe": "restaurant",
  "london-cafe": "restaurant",
  dongzhimen: "office",
  "london-tube": "office",
  "pek-arrivals": "hospitality",
};
export function uniform(id: string, map: string) {
  const hash = [...id].reduce((n, c) => n + c.charCodeAt(0), 0);
  return {
    role: uniforms[map] ?? "student",
    female: isFemaleNpc(id),
    hair: hash % 3 ? "loose" : "cropped",
    outfit: hash % 3 ? "casual" : "office",
  };
}

/** Rendered from the same model by scripts/avatar/portraits.mjs. */
export function npcPortrait(id: string, map: string) {
  const { role, female, outfit } = uniform(id, map);
  return `/art/career/${role}-${female ? "female" : "male"}${outfit === "office" ? "-office" : ""}.webp`;
}

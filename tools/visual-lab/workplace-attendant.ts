import type { Prop } from "./rooms.ts";

/** A separate standing NPC, not the player working at the desk. */
export const attendant = {
  id: "workplace-attendant",
  label: "Nhân viên điều phối",
  assetId: "workplace-coordination-attendant",
  visualAnchor: { x: 5.7, y: 4.18 },
  footprint: { left: 5.47, right: 5.93, top: 3.98, bottom: 4.38 },
  approach: { x: 6.4, y: 4.23 },
  artHeight: 2.71 * 32 * Math.SQRT2,
  height: 66,
  npc: true,
} satisfies Prop;

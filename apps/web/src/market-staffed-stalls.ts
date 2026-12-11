import type { Entity, Point } from "../../../packages/core/world.ts";

const counterY = 7.55;
const vendorY = 7.0;
const secondCounterY = 13.45;
// Sellers serve toward the central aisle from the outside of the south counters.
const secondVendorY = 14.0;

export const marketCounterIds = [
  "fruit-crate",
  "vegetable-crate",
  "dry-goods",
  "seasonal-fruit",
  "greens-shelf",
  "aromatics",
] as const;

export const marketStaffedStallPositions = {
  "fruit-crate": { x: 8.3, y: counterY },
  "vegetable-crate": { x: 10.8, y: counterY },
  "dry-goods": { x: 13.3, y: counterY },
  sun: { x: 8.3, y: vendorY },
  "seasonal-fruit": { x: 5, y: secondCounterY },
  "fruit-sample": { x: 5.88, y: 8.05 },
  "greens-shelf": { x: 7.5, y: secondCounterY },
  aromatics: { x: 10, y: secondCounterY },
  "flour-and-corn": { x: 15.35, y: 6.25 },
} as const satisfies Record<string, Point>;

// The ambient sellers have no quest/shop interaction of their own.
// The existing Tôn Mỹ entity remains the staffed checkout and quest target.
export const marketCounterAttendants = [
  { id: "market-vegetable-attendant", kind: "npc", x: 10.8, y: vendorY },
  { id: "market-dry-goods-attendant", kind: "npc", x: 13.3, y: vendorY },
  { id: "market-seasonal-attendant", kind: "npc", x: 5, y: secondVendorY },
  { id: "market-greens-attendant", kind: "npc", x: 7.5, y: secondVendorY },
  { id: "market-aromatics-attendant", kind: "npc", x: 10, y: secondVendorY },
] as const satisfies readonly Entity[];

export const marketSunCustomerPoint = { x: 8.3, y: 8.1 } as const;
export const marketCounterFootprint = { halfX: 1.2, halfY: 0.29 } as const;
export const marketReplacedDisplays: ReadonlySet<string> = new Set([
  "produce1",
  "produce2",
]);

export const marketSouthCustomerPoints = {
  "seasonal-fruit": { x: 5, y: 12.5 },
  "greens-shelf": { x: 7.5, y: 12.5 },
  aromatics: { x: 10, y: 12.5 },
} as const satisfies Record<string, Point>;

export const marketSouthStaffFloor = {
  left: 3.68,
  top: 13.74,
  right: 11.32,
  bottom: 14.96,
} as const;

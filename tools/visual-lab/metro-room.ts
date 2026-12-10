import type { Point, NavigationRect } from "../../packages/core/world.ts";
import type { Room, Prop } from "./rooms.ts";

const metreToImageZ = 32 * Math.SQRT2 * Math.cos(Math.PI / 6);
export const metroFloorY = 6.6;
const platformCenterY = 6.2;
export const metroTrackCut: NavigationRect = {
  left: 0.4,
  right: 7.6,
  top: metroFloorY,
  bottom: 7,
};
export const platformSprites = [1.6, 4, 6.4].map((x) => ({
  x,
  y: platformCenterY,
  artHeight: 133.0492,
  floorOneMetreZ: metreToImageZ,
  rootDownPx: 0.1415 * metreToImageZ,
}));

function furniture(
  id: string,
  label: string,
  anchor: Point,
  relativeFootprint: NavigationRect,
  preferredApproachWorldM: Point,
  modelHeightM: number,
  artHeight: number,
): Prop {
  return {
    id,
    assetId: id,
    label,
    visualAnchor: anchor,
    artHeight,
    height: modelHeightM * metreToImageZ,
    footprint: {
      left: anchor.x + relativeFootprint.left,
      right: anchor.x + relativeFootprint.right,
      top: anchor.y + relativeFootprint.top,
      bottom: anchor.y + relativeFootprint.bottom,
    },
    approach: {
      x: anchor.x + preferredApproachWorldM.x,
      y: anchor.y + preferredApproachWorldM.y,
    },
  };
}

export const kiosk = furniture(
  "metro-ticket-kiosk",
  "Máy bán vé",
  { x: 1.64, y: 1.03 },
  { left: -0.4, right: 0.4, top: -0.35, bottom: 0.34 },
  { x: 0, y: 0.99 },
  1.851,
  98.6555,
);
export const fareGate = furniture(
  "metro-transit-gate",
  "Cổng soát vé đang đóng",
  { x: 3.36, y: 3.79 },
  { left: -0.245, right: 0.72, top: -0.67, bottom: 0.67 },
  { x: 0, y: 1.05 },
  1.0565,
  86.8893,
);
export const wayfinding = furniture(
  "metro-wayfinding-post",
  "Biển chỉ lối ra sân ga",
  { x: 5.63, y: 1.55 },
  { left: -0.22, right: 0.22, top: -0.215, bottom: 0.215 },
  { x: 0, y: 0.84 },
  2.709,
  140.289,
);

export const platformInspection: Prop = {
  id: "metro-platform-inspection",
  label: "Dải gờ nổi ở mép sân ga",
  assetId: "metro-platform-edge",
  silhouette: "metro-edge-inspection",
  footprint: { left: 5.34, right: 6.57, top: 6.605, bottom: 6.77 },
  interactionFrame: {
    footprint: { left: 5.34, right: 6.57, top: 6.34, bottom: 6.63 },
    height: 3,
  },
  approach: { x: 6, y: 5.72 },
  height: 3,
};

export const metroRoom: Room = {
  id: "metro",
  label: "Ga tàu điện · Thử nghiệm",
  width: 8,
  height: 7,
  wallHeight: 82,
  spawn: { x: 1.15, y: 3.76 },
  walkable: [{ left: 0.4, right: 7.6, top: 0.35, bottom: metroFloorY }],
  props: [kiosk, fareGate, wayfinding, platformInspection],
};

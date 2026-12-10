import type { NavigationRect, Point } from "../../packages/core/world.ts";
import type { Prop, Room } from "./rooms.ts";

export const annexDividers: readonly NavigationRect[] = [
  { left: 3.69, right: 3.86, top: 0, bottom: 1.33 },
  { left: 3.69, right: 3.86, top: 2.73, bottom: 5.17 },
  { left: 3.69, right: 3.86, top: 6.72, bottom: 8 },
  { left: 0, right: 3.69, top: 3.91, bottom: 4.1 },
];
const portalWidth = 1.17;
function portal(
  id: string,
  label: string,
  x: number,
  y: number,
  approach: Point,
  exit: "apartment" | "annex",
  arrival: Point,
): Prop {
  const footprint = {
    left: x - portalWidth / 2,
    right: x + portalWidth / 2,
    top: y - 0.1,
    bottom: y + 0.1,
  };
  return {
    id,
    label,
    assetId: "annex-door-jambs",
    silhouette: "annex-portal",
    footprint,
    approach,
    height: 78,
    exit,
    arrival,
  };
}
export const annexEntry = portal(
  "flat-annex-entry",
  "Cửa sang khu phòng ngủ, bếp và phòng tắm",
  6.75,
  6.62,
  { x: 6.75, y: 5.86 },
  "annex",
  { x: 4.62, y: 6.82 },
);

function furnishing(
  id: string,
  label: string,
  x: number,
  y: number,
  width: number,
  depth: number,
  height: number,
  artHeight: number,
  approach: Point,
): Prop {
  const footprint = {
    left: x - width / 2,
    right: x + width / 2,
    top: y - depth / 2,
    bottom: y + depth / 2,
  };
  return {
    id,
    assetId: id,
    label,
    footprint,
    approach,
    height,
    artHeight,
    visualAnchor: { x, y },
    silhouette: "annex-furnishing",
  };
}

export const apartmentAnnex: Room = {
  id: "annex",
  label: "Căn hộ · Phòng ngủ, bếp và phòng tắm",
  width: 9,
  height: 8,
  wallHeight: 96,
  spawn: { x: 4.62, y: 6.82 },
  dividers: annexDividers,
  props: [
    furnishing("annex-bed", "Giường ngủ", 1.29, 1.17, 2, 2.22, 47, 151.604, {
      x: 2.98,
      y: 2.14,
    }),
    furnishing(
      "annex-induction-kitchen",
      "Bếp từ và bồn rửa chén",
      6.95,
      0.49,
      2.94,
      0.86,
      51,
      143.9104,
      { x: 6.92, y: 1.33 },
    ),
    furnishing(
      "annex-vanity",
      "Chậu rửa mặt",
      2.34,
      4.49,
      1.12,
      0.66,
      44,
      81.4587,
      { x: 2.34, y: 5.38 },
    ),
    furnishing("annex-toilet", "Bồn cầu", 0.92, 4.64, 0.62, 0.94, 36, 66.9772, {
      x: 0.92,
      y: 5.58,
    }),
    portal(
      "annex-exit",
      "Cửa về phòng khách",
      4.62,
      7.57,
      { x: 4.62, y: 6.82 },
      "apartment",
      { x: 6.75, y: 5.86 },
    ),
  ],
};

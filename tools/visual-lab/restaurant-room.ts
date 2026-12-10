import type { NavigationRect, Point } from "../../packages/core/world.ts";
import type { Prop, Room } from "./rooms.ts";

const el = 32 * Math.SQRT2 * Math.cos(Math.PI / 6);
function prop(
  id: string,
  label: string,
  assetId: string,
  at: Point,
  bounds: NavigationRect,
  approach: Point,
  heightM: number,
  artHeight: number,
): Prop {
  return {
    id,
    label,
    assetId,
    visualAnchor: at,
    approach,
    height: heightM * el,
    artHeight,
    footprint: {
      left: at.x + bounds.left,
      right: at.x + bounds.right,
      top: at.y + bounds.top,
      bottom: at.y + bounds.bottom,
    },
  };
}

const table = { left: -0.93, right: 0.93, top: -0.6075, bottom: 0.6075 };
const nearChair = { left: -0.243, right: 0.243, top: -0.249, bottom: 0.244 };
const farChair = { left: -0.243, right: 0.243, top: -0.244, bottom: 0.249 };
export const diningTable = prop(
  "restaurant-central-table",
  "Bàn ăn bốn chỗ",
  "dining-stone-table",
  { x: 2.6, y: 3.72 },
  table,
  { x: 4.03, y: 3.95 },
  1.13,
  105.4438,
);
export const servingCounter = prop(
  "restaurant-serving-counter",
  "Quầy phục vụ",
  "dining-service-counter",
  { x: 6.8, y: 0.95 },
  { left: -1.38, right: 1.38, top: -0.405, bottom: 0.451 },
  { x: 7.63, y: 2.12 },
  1.365,
  133.5017,
);
export const diningChair = prop(
  "restaurant-near-chair-a",
  "Ghế cạnh lối đi",
  "dining-oak-chair-north",
  { x: 3.09, y: 4.7 },
  nearChair,
  { x: 3.63, y: 4.94 },
  0.973,
  65.6195,
);

export const restaurantRoom: Room = {
  id: "restaurant",
  label: "Nhà hàng Bắc Kinh · Thử nghiệm",
  width: 9,
  height: 7,
  wallHeight: 92,
  spawn: { x: 6.87, y: 5.64 },
  walkable: [{ left: 0.43, right: 8.57, top: 0.43, bottom: 6.62 }],
  props: [
    diningTable,
    prop(
      "restaurant-far-chair-a",
      "Ghế phía tường thứ nhất",
      "dining-oak-chair-south",
      { x: 2.09, y: 2.74 },
      farChair,
      { x: 2.08, y: 2.15 },
      0.973,
      65.6195,
    ),
    prop(
      "restaurant-far-chair-b",
      "Ghế phía tường thứ hai",
      "dining-oak-chair-south",
      { x: 3.09, y: 2.74 },
      farChair,
      { x: 3.13, y: 2.15 },
      0.973,
      65.6195,
    ),
    prop(
      "restaurant-near-chair-b",
      "Ghế phía cửa sổ",
      "dining-oak-chair-north",
      { x: 2.09, y: 4.7 },
      nearChair,
      { x: 2.04, y: 5.24 },
      0.973,
      65.6195,
    ),
    diningChair,
    servingCounter,
  ],
};

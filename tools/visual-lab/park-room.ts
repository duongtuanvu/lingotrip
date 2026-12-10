import type { NavigationRect, Point } from "../../packages/core/world.ts";
import type { Prop, Room } from "./rooms.ts";

const elevation = 32 * Math.SQRT2 * Math.cos(Math.PI / 6);

function item(
  id: string,
  label: string,
  at: Point,
  box: NavigationRect,
  approach: Point,
  modelHeight: number,
  artHeight: number,
): Prop {
  return {
    id,
    assetId: id,
    label,
    visualAnchor: at,
    artHeight,
    height: modelHeight * elevation,
    footprint: {
      left: at.x + box.left,
      right: at.x + box.right,
      top: at.y + box.top,
      bottom: at.y + box.bottom,
    },
    approach,
  };
}

// The lawn is a planting island, not arbitrarily blocked paving. The four
// surface polygons are used by both navigation and floor art.
export const parkPaths: NavigationRect[] = [
  { left: 0.62, right: 8.38, top: 0.45, bottom: 2.47 },
  { left: 0.62, right: 8.38, top: 5.34, bottom: 7.53 },
  { left: 0.62, right: 3.05, top: 2.42, bottom: 5.4 },
  { left: 6.06, right: 8.38, top: 2.42, bottom: 5.4 },
];
export const bench = item(
  "park-slat-bench",
  "Ghế dài trong công viên",
  { x: 1.65, y: 3.55 },
  { left: -0.955, right: 0.955, top: -0.32, bottom: 0.336 },
  { x: 1.65, y: 4.47 },
  1.0025,
  104.0861,
);
export const tree = item(
  "park-courtyard-tree",
  "Cây bóng mát",
  { x: 4.51, y: 3.87 },
  { left: -0.615, right: 0.615, top: -0.615, bottom: 0.615 },
  { x: 4.51, y: 5.49 },
  4.0556,
  200.0264,
);
export const planter = item(
  "park-flowering-planter",
  "Bồn hoa cuối lối đi",
  { x: 6.82, y: 6.81 },
  { left: -0.77, right: 0.77, top: -0.405, bottom: 0.405 },
  { x: 6.82, y: 5.93 },
  0.8379,
  87.3418,
);
export const lamp = item(
  "park-path-light",
  "Đèn đọc sách ngoài trời",
  { x: 2.6, y: 4.94 },
  { left: -0.19, right: 0.19, top: -0.19, bottom: 0.19 },
  { x: 2.52, y: 5.58 },
  2.2985,
  125.8084,
);

export const parkRoom: Room = {
  id: "park",
  label: "Công viên đô thị · Thử nghiệm",
  width: 9,
  height: 8,
  wallHeight: 95,
  spawn: { x: 1.37, y: 6.53 },
  walkable: parkPaths,
  props: [bench, tree, planter, lamp],
};

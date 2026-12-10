import type {
  NavigationRect,
  Point,
  World,
} from "../../packages/core/world.ts";

import { workplaceRoom } from "./workplace-room.ts";

import { annexEntry, apartmentAnnex } from "./apartment-annex.ts";

import { restaurantRoom } from "./restaurant-room.ts";
import { parkRoom } from "./park-room.ts";
import { metroRoom } from "./metro-room.ts";

export type StyleId = "cozy" | "premium" | "urban";
export const palettes = {
  cozy: {
    label: "A · Ấm",
    backdrop: 0x475b6c,
    floor: 0xd9b992,
    floorAlt: 0xe7cda9,
    wall: 0xa7b9ac,
    actor: 0xb06446,
    top: 0xeab088,
    front: 0x986951,
    side: 0xbd8d6b,
  },
  premium: {
    label: "B · Tinh tế",
    backdrop: 0x2f3c54,
    floor: 0xababae,
    floorAlt: 0xc7c8c4,
    wall: 0x7d92af,
    actor: 0x54668d,
    top: 0x93b3b8,
    front: 0x596e80,
    side: 0x718b9a,
  },
  urban: {
    label: "C · Đô thị",
    backdrop: 0x385162,
    floor: 0xabc4c5,
    floorAlt: 0xcaddd6,
    wall: 0x8c9db4,
    actor: 0xac4d56,
    top: 0xd89373,
    front: 0x966377,
    side: 0xaf7f86,
  },
} as const;

export type RoomId =
  | "street"
  | "apartment"
  | "cafe"
  | "workplace"
  | "store"
  | "annex"
  | "metro"
  | "park"
  | "restaurant";
export type Prop = {
  id: string;
  label: string;
  footprint: NavigationRect;
  approach: Point;
  height: number;
  assetId: string;
  artHeight?: number;
  visualAnchor?: Point;
  silhouette?:
    | "sofa"
    | "table"
    | "door"
    | "lamp"
    | "cafe-counter"
    | "cafe-shelf"
    | "cafe-banquette"
    | "cafe-roundtable"
    | "cafe-chair"
    | "cafe-glass-door"
    | "store-shelf"
    | "store-cashier"
    | "store-glass-door"
    | "annex-portal"
    | "annex-furnishing"
    | "metro-edge-inspection";

  interactionFrame?: { footprint: NavigationRect; height: number };
  npc?: true;
  workplaceKind?: "desk" | "rack" | "parcels" | "door";
  exit?: RoomId;
  arrival?: Point;
  attachments?: {
    assetId: string;
    point: Point;
    z: number;
    artHeight: number;
  }[];
};
export type Room = {
  id: RoomId;
  label: string;
  width: number;
  height: number;
  spawn: Point;
  props: Prop[];
  wallHeight?: number;
  walkable?: NavigationRect[];
  dividers?: readonly NavigationRect[];
};
export const rooms: Record<RoomId, Room> = {
  restaurant: restaurantRoom,
  park: parkRoom,
  metro: metroRoom,
  street: {
    id: "street",
    label: "Phố · Bố cục thử",
    width: 10,
    height: 8,
    spawn: { x: 7.25, y: 5.25 },
    walkable: [
      { left: 0, top: 1.65, right: 10, bottom: 5.8 },
      { left: 6.87, top: 5.55, right: 8.7, bottom: 8 },
    ],
    props: [
      {
        id: "street-store",
        label: "Cửa vào cửa hàng",
        footprint: { left: 0.1, top: 0.07, right: 1.27, bottom: 1.39 },
        approach: { x: 0.68, y: 2.25 },
        height: 68,
        visualAnchor: { x: 0.685, y: 1.12 },
        assetId: "lab-street-storefront",
        exit: "store",
      },
      {
        id: "street-building",
        label: "Cửa vào văn phòng logistics",
        footprint: { left: 1.2, top: 0, right: 4.2, bottom: 1.5 },
        approach: { x: 2.75, y: 2.25 },
        height: 112,
        artHeight: 174,
        visualAnchor: { x: 2.7, y: 0.93 },
        assetId: "trial-modern-tower",
        exit: "workplace",
        interactionFrame: {
          footprint: { left: 2.65, top: 0.92, right: 3.46, bottom: 1.22 },
          height: 28,
        },
      },
      {
        id: "street-cafe",
        label: "Cửa quán cà phê",
        footprint: { left: 4.4, top: 0.24, right: 6.75, bottom: 1.5 },
        approach: { x: 5.75, y: 2.25 },
        height: 67,
        artHeight: 118,
        visualAnchor: { x: 5.575, y: 1.1 },
        assetId: "trial-street-cafe-frontage",
        exit: "cafe",
      },
      {
        id: "street-planter",
        label: "Bồn cây",
        footprint: { left: 3.4, top: 3.15, right: 5.2, bottom: 4.42 },
        approach: { x: 4.25, y: 5.0 },
        height: 48,
        artHeight: 100,
        visualAnchor: { x: 4.3, y: 3.79 },
        assetId: "trial-street-planter",
      },
      {
        id: "street-bike-rack",
        label: "Giá đỗ xe đạp",
        footprint: { left: 0.8, top: 4.15, right: 2.25, bottom: 4.86 },
        approach: { x: 1.45, y: 5.25 },
        height: 45,
        artHeight: 80,
        visualAnchor: { x: 1.525, y: 4.5 },
        assetId: "trial-street-bicycle-rack",
      },
      {
        id: "street-door",
        label: "Cửa sảnh chung cư",
        footprint: { left: 7, top: 0, right: 9.25, bottom: 1.5 },
        approach: { x: 8.25, y: 2.25 },
        height: 74,
        artHeight: 111,
        visualAnchor: { x: 8.125, y: 0.94 },
        assetId: "trial-street-glass-lobby",
        exit: "apartment",
      },
    ],
  },
  apartment: {
    id: "apartment",
    label: "Căn hộ · Bố cục thử",
    width: 8,
    height: 7,
    spawn: { x: 5.75, y: 4.75 },
    wallHeight: 108,
    props: [
      {
        id: "flat-sofa",
        label: "Ghế sofa",
        footprint: { left: 1, top: 0, right: 4.45, bottom: 1.23 },
        approach: { x: 2.75, y: 1.75 },
        height: 50,
        artHeight: 144,
        visualAnchor: { x: 2.725, y: 0.62 },
        silhouette: "sofa",
        assetId: "trial-apartment-sofa",
      },
      {
        id: "flat-table",
        label: "Bàn trà",
        footprint: { left: 1.65, top: 2.4, right: 3.85, bottom: 3.6 },
        approach: { x: 4.4, y: 3.25 },
        height: 25,
        artHeight: 109,
        visualAnchor: { x: 2.75, y: 3 },
        silhouette: "table",
        assetId: "trial-apartment-coffee-table",
      },
      {
        id: "flat-lamp",
        label: "Đèn cây",
        footprint: { left: 4.72, top: 0.38, right: 5.22, bottom: 0.88 },
        approach: { x: 4.95, y: 1.45 },
        height: 66,
        artHeight: 99,
        visualAnchor: { x: 4.97, y: 0.63 },
        silhouette: "lamp",
        assetId: "trial-apartment-floor-lamp",
      },
      {
        id: "flat-door",
        label: "Cửa ra phố",
        footprint: { left: 5.5, top: 0, right: 7.25, bottom: 0.32 },
        approach: { x: 6.25, y: 1.25 },
        height: 88,
        artHeight: 126,
        visualAnchor: { x: 6.375, y: 0.14 },
        silhouette: "door",
        assetId: "trial-apartment-door",
        exit: "street",
      },
      annexEntry,
    ],
  },
  annex: apartmentAnnex,
  cafe: {
    id: "cafe",
    label: "Cửa hàng & cà phê · Bố cục thử",
    width: 9,
    height: 7,
    spawn: { x: 7.75, y: 1.65 },
    wallHeight: 112,
    props: [
      {
        id: "cafe-back-shelves",
        label: "Kệ cốc và cà phê",
        footprint: { left: 0.5, top: 0, right: 3.48, bottom: 0.45 },
        approach: { x: 3.75, y: 0.78 },
        height: 74,
        silhouette: "cafe-shelf",
        assetId: "lab-cafe-back-shelves",
      },
      {
        id: "cafe-order-counter",
        label: "Quầy gọi món",
        footprint: { left: 0.62, top: 1.3, right: 3.55, bottom: 2.3 },
        approach: { x: 2.75, y: 2.85 },
        height: 51,
        artHeight: 173,
        visualAnchor: { x: 2.085, y: 1.8 },
        silhouette: "cafe-counter",
        assetId: "lab-cafe-order-counter",
        attachments: [
          {
            assetId: "lab-cafe-espresso",
            point: { x: 1.48, y: 1.66 },
            z: 51,
            artHeight: 65,
          },
        ],
      },
      {
        id: "cafe-shop-shelves",
        label: "Kệ bánh và đồ uống",
        footprint: { left: 0.55, top: 4.1, right: 1.53, bottom: 5.62 },
        approach: { x: 2.12, y: 4.9 },
        height: 53,
        silhouette: "cafe-shelf",
        assetId: "lab-cafe-shop-shelves",
      },
      {
        id: "cafe-bench",
        label: "Ghế dài cạnh cửa sổ",
        footprint: { left: 4.48, top: 0.03, right: 6.5, bottom: 0.88 },
        approach: { x: 5.45, y: 1.19 },
        height: 43,
        silhouette: "cafe-banquette",
        assetId: "lab-cafe-bench",
      },
      {
        id: "cafe-round-table",
        label: "Bàn tròn cạnh cửa sổ",
        footprint: { left: 4.75, top: 1.55, right: 6.1, bottom: 2.76 },
        approach: { x: 6.57, y: 2.13 },
        height: 31,
        artHeight: 68,
        visualAnchor: { x: 5.425, y: 2.155 },
        silhouette: "cafe-roundtable",
        assetId: "lab-cafe-round-table",
      },
      {
        id: "cafe-chair",
        label: "Ghế tựa",
        footprint: { left: 5.05, top: 3.12, right: 5.84, bottom: 3.85 },
        approach: { x: 5.44, y: 4.41 },
        height: 42,
        artHeight: 69,
        visualAnchor: { x: 5.445, y: 3.48 },
        silhouette: "cafe-chair",
        assetId: "lab-cafe-chair",
      },
      {
        id: "cafe-door",
        label: "Cửa ra vỉa hè",
        footprint: { left: 7.0, top: 0, right: 8.53, bottom: 0.42 },
        approach: { x: 7.75, y: 1.25 },
        height: 89,
        silhouette: "cafe-glass-door",
        assetId: "lab-cafe-glass-door",
        exit: "street",
        // Same authored street approach from which the player enters.
        arrival: { x: 5.75, y: 2.25 },
      },
    ],
  },
  workplace: workplaceRoom,
  store: {
    id: "store",
    label: "Cửa hàng · Bố cục thử",
    width: 8,
    height: 6,
    spawn: { x: 6.55, y: 1.66 },
    wallHeight: 107,
    props: [
      {
        id: "store-wall-shelf",
        label: "Kệ hàng sát tường",
        footprint: { left: 0.74, top: 0.08, right: 2.35, bottom: 0.91 },
        approach: { x: 1.54, y: 1.44 },
        height: 74,
        artHeight: 153,
        visualAnchor: { x: 1.55, y: 0.495 },
        silhouette: "store-shelf",
        assetId: "workplace-warehouse-rack",
      },
      {
        id: "store-stock-shelf",
        label: "Kệ hàng đóng gói",
        footprint: { left: 1.08, top: 2.6, right: 3.16, bottom: 3.49 },
        approach: { x: 2.15, y: 4.02 },
        height: 47,
        silhouette: "store-shelf",
        assetId: "lab-store-stock-shelf",
      },
      {
        id: "store-stock-display",
        label: "Hàng trưng bày",
        footprint: { left: 0.6, top: 4.42, right: 1.82, bottom: 5.18 },
        approach: { x: 2.4, y: 4.83 },
        height: 30,
        artHeight: 62,
        visualAnchor: { x: 1.21, y: 4.8 },
        silhouette: "store-shelf",
        assetId: "workplace-parcel-and-coffee-stock",
      },
      {
        id: "store-cashier",
        label: "Quầy thanh toán",
        footprint: { left: 5.2, top: 2.54, right: 7.6, bottom: 3.51 },
        approach: { x: 5.62, y: 4.04 },
        height: 50,
        artHeight: 165,
        visualAnchor: { x: 6.4, y: 3.025 },
        silhouette: "store-cashier",
        assetId: "lab-cafe-order-counter",
        attachments: [
          {
            assetId: "workplace-laptop",
            point: { x: 6.68, y: 2.95 },
            z: 48,
            artHeight: 38,
          },
        ],
      },
      {
        id: "store-door",
        label: "Cửa ra vỉa hè từ cửa hàng",
        footprint: { left: 5.77, top: 0, right: 7.41, bottom: 0.34 },
        approach: { x: 6.58, y: 1.24 },
        height: 86,
        silhouette: "store-glass-door",
        assetId: "lab-store-glass-door",
        exit: "street",
        arrival: { x: 0.68, y: 2.25 },
      },
    ],
  },
};

export function roomGeometry(room: Room): World {
  const dividers = (room.dividers ?? []).map((footprint, index) => ({
    id: `${room.id}-divider-${index}`,
    label: "Vách ngăn",
    footprint,
    exit: undefined,
    npc: undefined,
  }));
  const footprints = Object.fromEntries(
    [...room.props, ...dividers].map(({ id, footprint }) => [id, footprint]),
  );
  const approaches = Object.fromEntries(
    room.props.map(({ id, approach }) => [id, approach]),
  );
  return {
    id: room.id,
    title: room.label,
    subtitle: "Phòng thử kỹ thuật 2.5D",
    width: room.width,
    height: room.height,
    spawn: room.spawn,
    tiles: Array.from({ length: room.width * room.height }, () => 1),
    entities: [...room.props, ...dividers].map(
      ({ id, label, footprint, exit, npc }) => ({
        id,
        label,
        kind: exit ? "portal" : npc ? "npc" : "object",
        target: exit,
        x: (footprint.left + footprint.right) / 2,
        y: (footprint.top + footprint.bottom) / 2,
      }),
    ),
    navigation: {
      walkable: room.walkable ?? [
        { left: 0, top: 0, right: room.width, bottom: room.height },
      ],
      footprints,
      approaches,
    },
  };
}

export function previewCamera(
  room: Room,
  canvasWidth: number,
  canvasHeight: number,
) {
  const top = -(room.wallHeight ?? 95);
  const bottom = (room.width + room.height) * 16;
  return {
    x: (room.width - room.height) * 16,
    y: (top + bottom) / 2,
    zoom: Math.max(
      0.1,
      Math.min(
        1.35,
        (canvasWidth - 18) / ((room.width + room.height) * 32),
        (canvasHeight - 18) / (bottom - top),
      ),
    ),
  };
}

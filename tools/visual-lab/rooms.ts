import type {
  NavigationRect,
  Point,
  World,
} from "../../packages/core/world.ts";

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

export type RoomId = "street" | "apartment";
export type Prop = {
  id: string;
  label: string;
  footprint: NavigationRect;
  approach: Point;
  height: number;
  assetId: string;
  artHeight?: number;
  visualAnchor?: Point;
  silhouette?: "sofa" | "table" | "door" | "lamp";
  exit?: RoomId;
};
export type Room = {
  id: RoomId;
  label: string;
  width: number;
  height: number;
  spawn: Point;
  props: Prop[];
  wallHeight?: number;
};
export const rooms: Record<RoomId, Room> = {
  street: {
    id: "street",
    label: "Phố · Bố cục thử",
    width: 10,
    height: 8,
    spawn: { x: 7.25, y: 5.25 },
    props: [
      {
        id: "street-building",
        label: "Mặt tiền tòa nhà",
        footprint: { left: 1.2, top: 0, right: 4.3, bottom: 1.5 },
        approach: { x: 3.25, y: 2.25 },
        height: 88,
        artHeight: 174,
        assetId: "trial-modern-tower",
      },
      {
        id: "street-planter",
        label: "Bồn cây",
        footprint: { left: 3, top: 3, right: 5.75, bottom: 4.5 },
        approach: { x: 4.25, y: 5.25 },
        height: 27,
        assetId: "street-planter",
      },
      {
        id: "street-door",
        label: "Cửa căn hộ",
        footprint: { left: 7, top: 0, right: 9.25, bottom: 1.5 },
        approach: { x: 8.25, y: 2.25 },
        height: 68,
        assetId: "street-door",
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
    ],
  },
};

export function roomGeometry(room: Room): World {
  const footprints = Object.fromEntries(
    room.props.map(({ id, footprint }) => [id, footprint]),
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
    entities: room.props.map(({ id, label, footprint, exit }) => ({
      id,
      label,
      kind: exit ? "portal" : "object",
      target: exit,
      x: (footprint.left + footprint.right) / 2,
      y: (footprint.top + footprint.bottom) / 2,
    })),
    navigation: {
      walkable: [{ left: 0, top: 0, right: room.width, bottom: room.height }],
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

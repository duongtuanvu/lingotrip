import type { Point } from "../../packages/core/world.ts";
import { deskComposition } from "./desk-action.ts";
import type { Prop, Room } from "./rooms.ts";

/** Lab projection: each model metre maps to one tile on the floor plane. */
const ART_HEIGHT_PER_ORTHO = 32 * Math.SQRT2;
export const workplaceAltitude = ART_HEIGHT_PER_ORTHO * Math.cos(Math.PI / 6);

function footprint(origin: Point, width: number, depth: number) {
  return {
    left: origin.x - width / 2,
    right: origin.x + width / 2,
    top: origin.y - depth / 2,
    bottom: origin.y + depth / 2,
  };
}

function workstation(origin: Point): Prop {
  const authored = deskComposition(origin);
  return {
    id: "workplace-desk",
    label: "Bàn điều phối",
    assetId: "workplace-standing-work-desk",
    footprint: footprint(origin, 1.58, 0.767),
    approach: { x: origin.x, y: origin.y + 0.93 },
    visualAnchor: origin,
    height: (1.118 + 0.326) * workplaceAltitude,
    artHeight: 2.37 * ART_HEIGHT_PER_ORTHO,
    workplaceKind: "desk",
    attachments: [
      {
        assetId: "workplace-laptop-operator",
        point: authored.laptop,
        z: authored.mountM * workplaceAltitude,
        artHeight: 0.73 * ART_HEIGHT_PER_ORTHO,
      },
    ],
  };
}

function rack(
  id: string,
  label: string,
  origin: Point,
  stockHeight: number,
): Prop {
  return {
    id,
    label,
    assetId: "workplace-warehouse-rack",
    footprint: footprint(origin, 1.145, 0.56),
    approach: { x: origin.x, y: origin.y + 0.84 },
    visualAnchor: origin,
    height: 1.836 * workplaceAltitude,
    artHeight: 2.73 * ART_HEIGHT_PER_ORTHO,
    workplaceKind: "rack",
    attachments: [
      {
        assetId: "workplace-parcel-and-coffee-stock",
        point: { x: origin.x, y: origin.y + 0.03 },
        z: stockHeight * workplaceAltitude,
        artHeight: 1.126 * ART_HEIGHT_PER_ORTHO * 0.82,
      },
    ],
  };
}

const parcels: Point = { x: 7.5, y: 5.45 };
export const workplaceRoom: Room = {
  id: "workplace",
  label: "Văn phòng logistics · Bố cục thử",
  width: 9,
  height: 7,
  spawn: { x: 7.35, y: 2.55 },
  wallHeight: 102,
  props: [
    workstation({ x: 2.45, y: 2.6 }),
    rack("workplace-outbound", "Kệ kiện hàng xuất", { x: 1.7, y: 0.66 }, 0.736),
    rack("workplace-inbound", "Kệ kiện hàng đến", { x: 3.47, y: 0.66 }, 1.194),
    rack("workplace-reserve", "Kệ hàng dự phòng", { x: 5.25, y: 0.66 }, 0.736),
    {
      id: "workplace-parcels",
      label: "Kiện hàng chờ bàn giao",
      assetId: "workplace-parcel-and-coffee-stock",
      footprint: footprint(parcels, 0.72, 0.357),
      approach: { x: 6.68, y: 5.4 },
      visualAnchor: parcels,
      height: 0.456 * workplaceAltitude,
      artHeight: 1.126 * ART_HEIGHT_PER_ORTHO,
      workplaceKind: "parcels",
    },
    {
      id: "workplace-door",
      label: "Cửa văn phòng ra phố",
      assetId: "trial-street-glass-lobby",
      footprint: { left: 6.4, top: 0, right: 8.35, bottom: 0.5 },
      approach: { x: 7.35, y: 1.55 },
      visualAnchor: { x: 7.375, y: 0.12 },
      height: 86,
      artHeight: 111,
      workplaceKind: "door",
      exit: "street",
      arrival: { x: 2.75, y: 2.31 },
    },
  ],
};

import { worldById } from "./content.ts";
import { experienceOwnsWorld } from "./experiences.ts";
import { lifeDestinations, type LifeDestination } from "./life-character.ts";
import { lifeFactory, lifeFactoryWorld } from "./life-factory-world.ts";
import { lifeBistro, lifeBistroWorld } from "./life-bistro-world.ts";
import { lifeCafe, lifeCafeWorld } from "./life-cafe-world.ts";
import { lifeOffice, lifeOfficeWorld } from "./life-office-world.ts";
import type { World } from "./world.ts";

export const lifeHome = {
  world: "beijing-life-apartment",
  street: "dongcheng",
  door: "life-apartment-door",
  exit: "life-apartment-exit",
  leaseDesk: "life-home-lease-desk",
  bed: "life-home-bed",
  kitchen: "life-home-kitchen",
  wardrobe: "life-home-wardrobe",
  careDoor: "life-home-care-door",
  laundry: "life-home-laundry",
  table: "life-home-table",
  doorstep: { x: 2.55, y: 3.6 },
  entrance: { x: 2.55, y: 2.94 },
} as const;

const apartment: World = {
  id: lifeHome.world,
  title: "Căn hộ mẫu Đông Thành",
  subtitle: "Căn hộ cho xem trong chế độ Life",
  width: 9,
  height: 8,
  spawn: { x: 4.5, y: 6.4 },
  tiles: Array<number>(9 * 8).fill(0),
  entities: [
    {
      id: lifeHome.exit,
      kind: "portal",
      x: 4.5,
      y: 7.27,
      label: "Ra phố Đông Thành",
      target: lifeHome.street,
    },
    {
      id: lifeHome.leaseDesk,
      kind: "object",
      x: 1.61,
      y: 6.42,
      label: "Hồ sơ thuê căn hộ",
    },
    {
      id: lifeHome.bed,
      kind: "object",
      x: 1.85,
      y: 1.61,
      label: "Giường ngủ",
    },
    {
      id: lifeHome.wardrobe,
      kind: "object",
      x: 4.26,
      y: 0.86,
      label: "Tủ quần áo",
    },
    {
      id: lifeHome.kitchen,
      kind: "object",
      x: 7.1,
      y: 0.73,
      label: "Bếp căn hộ",
    },
    {
      id: "life-home-sofa",
      kind: "object",
      x: 7.21,
      y: 4.5,
      label: "Ghế sofa",
    },
    {
      id: lifeHome.table,
      kind: "object",
      x: 6.9,
      y: 5.98,
      label: "Bàn trà",
    },
  ],
};

/** Life-only destinations are deliberately absent from the Travel registry. */
export function lifeWorldById(destination: LifeDestination, id: string) {
  if (!Object.hasOwn(lifeDestinations, destination)) return;
  if (destination === "china") {
    if (id === lifeHome.world) return apartment;
    if (id === lifeCafe.world) return lifeCafeWorld;
    if (id === lifeBistro.world) return lifeBistroWorld;
    if (id === lifeOffice.world) return lifeOfficeWorld;
    if (id === lifeFactory.world) return lifeFactoryWorld;
  }
  if (experienceOwnsWorld(lifeDestinations[destination].experience, id))
    return worldById.get(id);
}

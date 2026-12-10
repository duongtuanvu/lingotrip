import { factoryQualityTargets } from "./life-factory-quality.ts";
import { factoryQuarantineTargets } from "./life-factory-quarantine.ts";
import type { World } from "./world.ts";

export const lifeFactory = {
  ...factoryQualityTargets,
  street: "dongcheng",
  facadeId: "life-factory-frontage",
  door: "life-factory-door",
  facade: { left: 1.25, right: 3.5, top: 10.75, bottom: 12 },
  entrance: { x: 2.35, y: 12.25 },
  doorstep: { x: 2.35, y: 12.95 },
  ground: { left: 1.65, right: 3.95, top: 11.98, bottom: 13.55 },
  exit: "life-factory-exit",
  desk: "factory-adjustable-desk",
  storage: "factory-carton-storage",
  quarantine: factoryQuarantineTargets.zone,
  pallet: { x: 2.35, y: 5.55, width: 1.04, depth: 0.78 },
  threshold: {
    x: 4.5,
    y: 7.43,
    left: 3.85,
    right: 5.15,
    back: 7.25,
    front: 7.76,
  },
  approaches: {
    supervisor: { x: 3.45, y: 3.28 },
    bench: { x: 6.37, y: 5.06 },
    exit: { x: 4.5, y: 7.1 },
    quarantine: { x: 2.35, y: 4.83 },
  },
} as const;
export const lifeFactoryWorld: World = {
  id: lifeFactory.world,
  title: "Phòng thực hành kiểm tra nhãn",
  subtitle: "Khu mô phỏng kiểm tra nhãn trên thùng giấy",
  width: 9,
  height: 8,
  tiles: Array<number>(72).fill(0),
  spawn: { x: 4.5, y: 6.65 },
  entities: [
    {
      id: lifeFactory.exit,
      kind: "portal",
      x: lifeFactory.threshold.x,
      y: lifeFactory.threshold.y,
      label: "Ra phố Đông Thành",
      target: lifeFactory.street,
    },
    {
      id: lifeFactory.supervisor,
      kind: "npc",
      x: 2.9,
      y: 3.03,
      label: "Lâm",
      role: "Quản ca hướng dẫn kiểm tra nhãn",
    },
    {
      id: lifeFactory.desk,
      kind: "object",
      x: 2.64,
      y: 1.82,
      label: "Bàn điều chỉnh độ cao của quản ca",
    },
    {
      id: lifeFactory.bench,
      kind: "object",
      x: 6.37,
      y: 4.13,
      label: "Bàn kiểm tra bốn thùng giấy",
    },
    {
      id: lifeFactory.storage,
      kind: "object",
      x: 8.28,
      y: 1.65,
      label: "Kệ thùng giấy sạch",
    },
    {
      id: lifeFactory.quarantine,
      kind: "object",
      x: lifeFactory.pallet.x,
      y: lifeFactory.pallet.y,
      label: "Khu vực chờ xử lý",
    },
  ],
};

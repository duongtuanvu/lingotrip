import type { World } from "./world.ts";

export const lifeCafe = {
  world: "beijing-life-cafe",
  street: "hutong",
  door: "life-cafe-door",
  facadeId: "life-cafe-frontage",
  exit: "life-cafe-exit",
  barista: "life-cafe-barista",
  espresso: "life-cafe-espresso",
  pickup: "life-cafe-pickup",
  table: "life-cafe-table",
  chair: "life-cafe-chair",
  facade: { left: 11.65, top: 1.55, right: 13.15, bottom: 2.69 },
  entrance: { x: 12.38, y: 2.73 },
  doorstep: { x: 12.38, y: 3.23 },
  threshold: {
    x: 4.8,
    y: 7.52,
    left: 4.15,
    right: 5.45,
    back: 7,
    front: 7.75,
  },
} as const;

/** Small opt-in Life interior, not a Travel map or the London café. */
export const lifeCafeWorld: World = {
  id: lifeCafe.world,
  title: "Quán cà phê trong ngõ",
  subtitle: "Ghé gọi một ly cà phê hoặc nước ép trái cây",
  width: 10,
  height: 8,
  tiles: Array<number>(80).fill(0),
  spawn: { x: 4.8, y: 6.62 },
  entities: [
    {
      id: lifeCafe.exit,
      kind: "portal",
      x: lifeCafe.threshold.x,
      y: lifeCafe.threshold.y,
      label: "Về ngõ Hutong",
      target: lifeCafe.street,
    },
    {
      id: lifeCafe.barista,
      kind: "npc",
      x: 5.9,
      y: 2,
      label: "Lâm Hiểu",
      role: "Nhân viên pha chế",
    },
    {
      id: lifeCafe.espresso,
      kind: "object",
      x: 4.2,
      y: 0.96,
      label: "Máy pha cà phê",
    },
    {
      id: lifeCafe.pickup,
      kind: "object",
      x: 7.4,
      y: 1.15,
      label: "Quầy nhận đồ uống",
    },
    {
      id: lifeCafe.table,
      kind: "object",
      x: 3.5,
      y: 4.3,
      label: "Bàn cà phê",
    },
    {
      id: lifeCafe.chair,
      kind: "object",
      x: 2.4,
      y: 4.3,
      label: "Ghế cạnh bàn cà phê",
    },
  ],
};

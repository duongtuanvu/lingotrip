import type { World } from "./world.ts";

export const lifeOffice = {
  world: "beijing-life-office",
  street: "dongcheng",
  door: "life-office-door",
  facadeId: "life-office-frontage",
  exit: "life-office-exit",
  coworker: "life-office-coworker",
  meetingBoard: "life-office-meeting-board",
  doorstep: { x: 8.24, y: 3.59 },
  entrance: { x: 8.24, y: 2.9 },
  facade: { left: 7.53, top: 0.99, right: 8.89, bottom: 2.57 },
  threshold: {
    x: 4.5,
    y: 7.46,
    left: 3.77,
    right: 5.23,
    back: 7.27,
    front: 7.75,
  },
  ground: { left: 7.87, top: 2.57, right: 8.61, bottom: 4.23 },
} as const;

/** Beijing Life interior; deliberately absent from the Travel content registry. */
export const lifeOfficeWorld: World = {
  id: lifeOffice.world,
  title: "Văn phòng Đông Thành",
  subtitle: "Khu làm việc và điều phối lịch họp",
  width: 9,
  height: 8,
  tiles: Array<number>(72).fill(0),
  spawn: { x: 4.5, y: 6.65 },
  entities: [
    {
      id: lifeOffice.exit,
      kind: "portal",
      x: lifeOffice.threshold.x,
      y: lifeOffice.threshold.y,
      label: "Ra phố Đông Thành",
      target: lifeOffice.street,
    },
    {
      id: lifeOffice.coworker,
      kind: "npc",
      x: 2.44,
      y: 3.62,
      label: "Lý Mai",
      role: "Đồng nghiệp phụ trách điều phối lịch họp",
    },
    {
      id: lifeOffice.meetingBoard,
      kind: "object",
      x: 6.85,
      y: 0.69,
      label: "Bảng lịch phòng họp",
    },
    {
      id: "life-office-workstation",
      label: "Bàn làm việc",
      kind: "object",
      x: 2.19,
      y: 1.74,
    },
    { id: "life-office-task-chair", kind: "object", x: 2.29, y: 2.75 },
    {
      id: "life-office-file-cabinet",
      label: "Tủ hồ sơ",
      kind: "object",
      x: 0.57,
      y: 2.7,
    },
    {
      id: "life-office-meeting-table",
      label: "Bàn họp",
      kind: "object",
      x: 6.77,
      y: 4.64,
    },
    { id: "life-office-meeting-chair", kind: "object", x: 6.77, y: 3.62 },
  ],
};

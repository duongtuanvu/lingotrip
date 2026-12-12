import { useMapActions } from "./visual-defaults.ts";
import {
  canStand,
  distance,
  route,
  type Point,
  type World,
} from "../../../packages/core/world.ts";

type SeatLocation = {
  world: string;
  entity: string;
  label: string;
  /** Pelvis alignment relative to the projected furniture origin in world units and pixels. */
  offset: Point;
  lift: number;
};
const seats: readonly SeatLocation[] = [
  {
    world: "beihai",
    entity: "leisure-bench",
    label: "Ghế nghỉ",
    offset: { x: 0, y: 0.27 },
    lift: 4,
  },
  {
    world: "hotel",
    entity: "lobby-seats",
    label: "Ghế ở sảnh",
    offset: { x: 0.06, y: 0.2 },
    lift: 7,
  },
  {
    world: "hotel-guest-room",
    entity: "guest-room-chair",
    label: "Ghế trong phòng",
    offset: { x: 0, y: 0.13 },
    lift: 6,
  },
  {
    world: "dongzhimen",
    entity: "priority-seats",
    label: "Ghế ưu tiên",
    offset: { x: 0, y: 0.29 },
    lift: 6,
  },
  {
    world: "dongzhimen-train-vestibule",
    entity: "station-train-bench",
    label: "Ghế trong toa",
    offset: { x: 0.11, y: 0.24 },
    lift: 5,
  },
  {
    world: "pek-arrivals",
    entity: "waiting-area",
    label: "Ghế khu chờ",
    offset: { x: 0, y: 0.27 },
    lift: 5,
  },
  {
    world: "london-cafe",
    entity: "cafe-banquette",
    label: "Ghế dài trong quán",
    offset: { x: 0.18, y: 0.27 },
    lift: 6,
  },
  {
    world: "london-tube",
    entity: "tube-bench",
    label: "Ghế sân ga",
    offset: { x: 0, y: 0.32 },
    lift: 5,
  },
  {
    world: "courtyard",
    entity: "greeting-bench",
    label: "Ghế trong sân",
    offset: { x: 0, y: 0.23 },
    lift: 5,
  },
  {
    world: "station",
    entity: "station-seating-a",
    label: "Ghế khu chờ",
    offset: { x: 0, y: 0.23 },
    lift: 5,
  },
];

const lifeSeats: readonly SeatLocation[] = [
  {
    world: "beijing-life-apartment",
    entity: "life-home-sofa",
    label: "Ghế sofa",
    offset: { x: 0.36, y: 0.23 },
    lift: 5,
  },
  {
    world: "beijing-life-office",
    entity: "life-office-task-chair",
    label: "Ghế làm việc",
    offset: { x: 0, y: 0.16 },
    lift: 6,
  },
  {
    world: "beijing-life-office",
    entity: "life-office-meeting-chair",
    label: "Ghế phòng họp",
    offset: { x: 0, y: 0.16 },
    lift: 6,
  },
  {
    world: "beijing-life-cafe",
    entity: "life-cafe-chair",
    label: "Ghế cạnh bàn cà phê",
    offset: { x: 0, y: 0.17 },
    lift: 5,
  },
  {
    world: "beijing-life-bistro",
    entity: "life-bistro-player-chair",
    label: "Ghế cạnh bàn ăn chung",
    offset: { x: 0, y: 0.17 },
    lift: 5,
  },
  {
    world: "pek-arrivals",
    entity: "waiting-bench-2",
    label: "Ghế khu chờ",
    offset: { x: 0, y: 0.27 },
    lift: 5,
  },
  {
    world: "hotel",
    entity: "hotel-chair-west",
    label: "Ghế ở sảnh",
    offset: { x: 0, y: 0.19 },
    lift: 6,
  },
  {
    world: "london-cafe",
    entity: "cafe-stool-west",
    label: "Ghế đẩu",
    offset: { x: 0, y: 0.16 },
    lift: 6,
  },
  {
    world: "london-cafe",
    entity: "cafe-stool-south",
    label: "Ghế đẩu",
    offset: { x: 0, y: 0.16 },
    lift: 6,
  },
];

export function physicalSeatPreview(search: string) {
  return useMapActions(search);
}

export function physicalSeatTarget(
  world: string,
  entity: string,
  search: string,
  life = false,
) {
  if (!physicalSeatPreview(search)) return;
  const matches = (seat: SeatLocation) =>
    seat.world === world && seat.entity === entity;
  return seats.find(matches) ?? (life ? lifeSeats.find(matches) : undefined);
}

export function physicalSeatAvailable(
  world: string,
  search: string,
  life = false,
) {
  return (
    physicalSeatPreview(search) &&
    (seats.some((seat) => seat.world === world) ||
      (life && lifeSeats.some((seat) => seat.world === world)))
  );
}

export function physicalSeatTexture(avatar: string): string | undefined {
  if (avatar === "traveler-male") return "pilot-seat-male-pose";
  if (avatar === "traveler-female") return "pilot-seat-female-pose";
}

export function physicalSeatApproach(
  world: World,
  entity: Point & { id: string },
  from: Point,
) {
  const foot = world.navigation?.footprints[entity.id];
  const candidates = [];
  const authored = world.navigation?.approaches[entity.id];
  if (authored) candidates.push(authored);
  if (foot) {
    for (const margin of [0.18, 0.34, 0.56]) {
      for (const offset of [0, -0.36, 0.36]) {
        candidates.push(
          { x: entity.x + offset, y: foot.bottom + margin },
          { x: foot.right + margin, y: entity.y + offset },
          { x: foot.left - margin, y: entity.y + offset },
          { x: entity.x + offset, y: foot.top - margin },
        );
      }
    }
  }
  for (const point of candidates) {
    if (!canStand(world, point)) continue;
    if (distance(from, point) <= 0.17) return { point, path: [] };
    const path = route(world, from, point, 0.11);
    if (path.length && distance(path.at(-1)!, point) <= 0.17)
      return { point, path };
  }
}

const stops = [
  { floor: 1, worldId: "hotel", label: "Sảnh (tầng 1)" },
  { floor: 2, worldId: "hotel-guest-room", label: "Phòng nghỉ (tầng 2)" },
] as const;

const routes = {
  1: {
    from: "hotel-guest-room",
    portalId: "leave-guest-room",
    target: "hotel",
  },
  2: {
    from: "hotel",
    portalId: "to-guest-room",
    target: "hotel-guest-room",
  },
} as const;

export type HotelElevatorDestination = (typeof routes)[keyof typeof routes];

export const hotelElevatorStops = stops;

export function hotelElevatorDestination(
  worldId: string,
  floor: number,
): HotelElevatorDestination | undefined {
  if (floor !== 1 && floor !== 2) return;
  const route = routes[floor];
  if (worldId === route.from) return route;
}

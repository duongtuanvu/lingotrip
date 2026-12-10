export type HotelCheckIn = "awaiting" | "ready" | "collected";

export const hotelCheckInTargets = {
  world: "hotel",
  reception: "wang",
  conversation: "hotel-check-in-v1",
  keyStand: "key-card-stand",
  directory: "floor-directory",
} as const;

export function hotelCheckInPreview(search: string) {
  const query = new URLSearchParams(search);
  return (
    query.get("hotel") !== "legacy" &&
    query.get("visual-style") === "cartoon" &&
    query.get("map-actions") === "preview"
  );
}

export function advanceHotelCheckIn(
  state: HotelCheckIn,
  step: "reservation-confirmed" | "collect-card",
): HotelCheckIn {
  if (step === "reservation-confirmed" && state === "awaiting") return "ready";
  if (step === "collect-card" && state === "ready") return "collected";
  return state;
}

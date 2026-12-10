import { usesStationCartoon } from "./station-platform.ts";

export const stationTicketMachine = "ticket-machine";
export const stationTicketGate = "card-gate";
export type StationTicketState = "idle" | "selected" | "printed" | "validated";
export type StationTicketAction =
  | "select"
  | "print"
  | "scan"
  | "cancel"
  | "board";

export function stationTicketPreview(world: string, search: string) {
  const params = new URLSearchParams(search);
  return (
    params.get("map-actions") === "preview" &&
    params.get("visual-style") === "cartoon" &&
    usesStationCartoon(world, search)
  );
}

export function nextStationTicket(
  state: StationTicketState,
  action: StationTicketAction,
) {
  if (action === "select" && state === "idle") return "selected";
  if (action === "print" && state === "selected") return "printed";
  if (action === "cancel" && state === "selected") return "idle";
  if (action === "scan" && state === "printed") return "validated";
  if (action === "board" && state === "validated") return "idle";
  return state;
}

export const stationTicketNotice = (state: StationTicketState) =>
  state === "printed"
    ? "Bạn hãy quét vé mẫu tại cổng soát vé trước khi lên toa tàu."
    : "Bạn hãy lấy vé mẫu ở máy bán vé, rồi quét vé ở cổng soát vé trước khi lên toa tàu.";

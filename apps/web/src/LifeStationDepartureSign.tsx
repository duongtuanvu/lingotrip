import type { LifeStationDeparture } from "../../../packages/core/life-station-departures.ts";
import { lifeHoursLabel } from "./LifeConvenienceHoursSign.tsx";

export function LifeStationDepartureSign({
  view,
}: {
  view: LifeStationDeparture;
}) {
  if (view.state === "unsupported") return null;
  return (
    <section className="life-place-hours" aria-label="Chuyến tàu mô phỏng">
      <strong>Chuyến tàu mô phỏng</strong>
      <p>Chỉ dùng trong trò chơi, không phải lịch tàu thật.</p>
      {view.state === "scheduled" ? (
        <p>
          {view.minutesUntil === 0
            ? "Đến giờ chuyến mô phỏng: "
            : "Chuyến tiếp theo: "}
          {lifeHoursLabel(view.minuteOfDay)}, ngày {view.day}
          {view.minutesUntil > 0
            ? ` · Còn ${view.minutesUntil} phút trong game`
            : ""}
          .
        </p>
      ) : (
        <p>Chưa đọc được giờ chuyến tàu trong game.</p>
      )}
    </section>
  );
}

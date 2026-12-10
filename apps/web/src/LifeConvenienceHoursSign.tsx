import {
  lifeConvenienceHours,
  type LifePlaceHoursView,
} from "../../../packages/core/life-place-hours.ts";

export function lifeHoursLabel(minute: number) {
  return `${String(Math.trunc(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
}

export function LifeConvenienceHoursSign({
  view,
}: {
  view: Exclude<LifePlaceHoursView, { state: "unsupported" }>;
}) {
  const opening = lifeHoursLabel(lifeConvenienceHours.opensAt);
  const closing = lifeHoursLabel(lifeConvenienceHours.closesAt);
  return (
    <section
      className="life-place-hours"
      aria-label="Giờ mở cửa cửa hàng tiện lợi"
    >
      <strong>
        {view.state === "open"
          ? "Cửa hàng đang mở cửa"
          : view.state === "closed"
            ? "Cửa hàng đang đóng cửa"
            : "Chưa xác định giờ mở cửa"}
      </strong>
      <span>
        {opening}–{closing} hằng ngày
      </span>
      {view.state === "closed" && (
        <p>
          Cửa hàng mở lại lúc {lifeHoursLabel(view.nextOpening.minuteOfDay)},
          ngày {view.nextOpening.day} trong game.
        </p>
      )}
    </section>
  );
}

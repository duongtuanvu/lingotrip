import {
  lifeConvenienceHours,
  lifeRestaurantHours,
  type LifePlaceHoursView,
} from "../../../packages/core/life-place-hours.ts";

export function lifeHoursLabel(minute: number) {
  return `${String(Math.trunc(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
}

export function LifeConvenienceHoursSign({
  view,
  restaurant = false,
}: {
  restaurant?: boolean;
  view: Exclude<LifePlaceHoursView, { state: "unsupported" }>;
}) {
  const venue = restaurant ? lifeRestaurantHours : lifeConvenienceHours;
  const place = restaurant ? "Nhà hàng" : "Cửa hàng";
  const opening = lifeHoursLabel(venue.opensAt);
  const closing = lifeHoursLabel(venue.closesAt);
  return (
    <section
      className="life-place-hours"
      aria-label={
        restaurant ? "Giờ mở cửa nhà hàng" : "Giờ mở cửa cửa hàng tiện lợi"
      }
    >
      <strong>
        {view.state === "open"
          ? `${place} đang mở cửa`
          : view.state === "closed"
            ? `${place} đang đóng cửa`
            : "Chưa xác định giờ mở cửa"}
      </strong>
      <span>
        {opening}–{closing} hằng ngày
      </span>
      {view.state === "closed" && (
        <p>
          {place} mở lại lúc {lifeHoursLabel(view.nextOpening.minuteOfDay)},
          ngày {view.nextOpening.day} trong game.
        </p>
      )}
    </section>
  );
}

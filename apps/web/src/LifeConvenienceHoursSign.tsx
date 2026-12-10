import {
  lifeConvenienceHours,
  lifeRestaurantHours,
  lifeOfficeHours,
  type LifeHourVenue,
  type LifePlaceHoursView,
} from "../../../packages/core/life-place-hours.ts";

export function lifeHoursLabel(minute: number) {
  return `${String(Math.trunc(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
}

export function LifeConvenienceHoursSign({
  view,
  venue = lifeConvenienceHours,
}: {
  venue?: LifeHourVenue;
  view: Exclude<LifePlaceHoursView, { state: "unsupported" }>;
}) {
  const place =
    venue === lifeOfficeHours
      ? "Văn phòng"
      : venue === lifeRestaurantHours
        ? "Nhà hàng"
        : "Cửa hàng";
  const label =
    venue === lifeOfficeHours
      ? "Giờ mở cửa văn phòng"
      : venue === lifeRestaurantHours
        ? "Giờ mở cửa nhà hàng"
        : "Giờ mở cửa cửa hàng tiện lợi";
  const opening = lifeHoursLabel(venue.opensAt);
  const closing = lifeHoursLabel(venue.closesAt);
  return (
    <section className="life-place-hours" aria-label={label}>
      <strong>
        {view.state === "open"
          ? `${place} đang mở cửa`
          : view.state === "closed"
            ? `${place} đang đóng cửa`
            : "Chưa xác định giờ mở cửa"}
      </strong>
      <span>
        {opening}–{closing}{" "}
        {venue === lifeOfficeHours ? "từ thứ Hai đến thứ Sáu" : "hằng ngày"}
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

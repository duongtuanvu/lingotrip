import { readLifeNpcSchedule } from "../../../packages/core/life-npc-schedule.ts";

const weekdays = {
  monday: "Thứ Hai",
  tuesday: "Thứ Ba",
  wednesday: "Thứ Tư",
  thursday: "Thứ Năm",
  friday: "Thứ Sáu",
  saturday: "Thứ Bảy",
  sunday: "Chủ nhật",
} as const;
const formatTime = (minute: number) =>
  [Math.floor(minute / 60), minute % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");

export function LifeNpcSchedulePanel({
  scope,
  clock,
}: {
  scope: Parameters<typeof readLifeNpcSchedule>[0];
  clock: unknown;
}) {
  const schedule = readLifeNpcSchedule(scope, clock);
  if (schedule.state === "unsupported") return null;
  const title = `Lịch của ${schedule.npc.name}`;
  return (
    <section className="life-schedule-panel" aria-label={title}>
      <strong>{title}</strong>
      {schedule.state === "unavailable" ? (
        <span>
          Chưa đọc được lịch. Bạn vẫn có thể đến gặp nhân vật trong khu này.
        </span>
      ) : (
        <>
          <span>{schedule.activity.vi}</span>
          <span>
            {schedule.appointment.status === "now"
              ? "Ca hiện tại"
              : "Ca tiếp theo"}
            : {weekdays[schedule.appointment.session.weekday]}, ngày{" "}
            {schedule.appointment.session.day},{" "}
            {formatTime(schedule.appointment.session.startMinuteOfDay)}–
            {formatTime(schedule.appointment.session.endMinuteOfDay)}.
          </span>
        </>
      )}
    </section>
  );
}

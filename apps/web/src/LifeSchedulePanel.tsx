import type { LifeCharacter } from "../../../packages/core/life-character.ts";
import type { LifeClock } from "../../../packages/core/life-clock.ts";
import { readLifeSchedule } from "../../../packages/core/life-schedule.ts";

const weekdayLabels = {
  monday: "Thứ Hai",
  tuesday: "Thứ Ba",
  wednesday: "Thứ Tư",
  thursday: "Thứ Năm",
  friday: "Thứ Sáu",
  saturday: "Thứ Bảy",
  sunday: "Chủ nhật",
} as const;

function formatHour(minuteOfDay: number) {
  const hour = Math.floor(minuteOfDay / 60)
    .toString()
    .padStart(2, "0");
  const minute = (minuteOfDay % 60).toString().padStart(2, "0");
  return `${hour}:${minute}`;
}

export function LifeSchedulePanel({
  role,
  clock,
}: {
  role: LifeCharacter["role"];
  clock: LifeClock;
}) {
  const schedule = readLifeSchedule(role, clock);
  const active = schedule.dayStatus === "active" && schedule.today !== null;
  const session = active ? schedule.today : schedule.next;
  const title = session.kind === "study" ? "Lịch học" : "Lịch làm việc";
  const sessionLabel = session.kind === "study" ? "Buổi học" : "Ca làm";
  const status =
    schedule.dayStatus === "off"
      ? "Hôm nay bạn được nghỉ."
      : schedule.dayStatus === "finished"
        ? `${sessionLabel} hôm nay đã kết thúc.`
        : null;

  return (
    <section aria-label={title} className="life-schedule-panel">
      <strong>{title}</strong>
      {status && <span>{status}</span>}
      <span>
        {active
          ? `${sessionLabel} đang diễn ra:`
          : `${sessionLabel} tiếp theo:`}{" "}
        {weekdayLabels[session.weekday]}, ngày {session.day}, từ{" "}
        {formatHour(session.startMinuteOfDay)} đến{" "}
        {formatHour(session.endMinuteOfDay)}.
      </span>
    </section>
  );
}

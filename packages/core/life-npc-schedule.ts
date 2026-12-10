import { decodeLifeClock, readLifeCalendar } from "./life-clock.ts";
import { factoryQualityTargets } from "./life-factory-quality.ts";
import { lifeOffice } from "./life-office-world.ts";
import { readLifeSchedule, type LifeScheduleSession } from "./life-schedule.ts";

export const lifeNpcScheduleProfiles = [
  {
    world: lifeOffice.world,
    npcId: lifeOffice.coworker,
    name: "Lý Mai",
    role: "office",
  },
  {
    world: factoryQualityTargets.world,
    npcId: factoryQualityTargets.supervisor,
    name: "Lâm",
    role: "factory",
  },
] as const;

export type LifeNpcScheduleScope = Readonly<{
  mode: string;
  destination: string;
  world: string;
  npcId: string;
}>;
type Profile = (typeof lifeNpcScheduleProfiles)[number];
type ActivityCode =
  | "preparing"
  | "office-coordinating-meetings"
  | "factory-checking-labels"
  | "lunch-break"
  | "off-shift"
  | "day-off";
type Activity = Readonly<{ code: ActivityCode; vi: string }>;
type Appointment = Readonly<{
  status: "now" | "next";
  session: LifeScheduleSession;
  minutesUntil: number;
}>;
export type LifeNpcScheduleView =
  | Readonly<{ state: "unsupported" }>
  | Readonly<{ state: "unavailable"; npc: Profile; interaction: "unchanged" }>
  | Readonly<{
      state: "ready";
      npc: Profile;
      interaction: "unchanged";
      activity: Activity;
      appointment: Appointment;
    }>;

/**
 * Advisory authored routine using the Life clock. It neither moves the NPC
 * nor blocks existing career actions, even when the clock save is unreadable.
 */
export function readLifeNpcSchedule(
  scope: LifeNpcScheduleScope,
  clock: unknown,
): LifeNpcScheduleView {
  const npc = lifeNpcScheduleProfiles.find(
    (profile) => profile.world === scope.world && profile.npcId === scope.npcId,
  );
  if (scope.mode !== "life" || scope.destination !== "china" || !npc)
    return { state: "unsupported" };
  const current = decodeLifeClock(clock);
  if (!current) return { state: "unavailable", npc, interaction: "unchanged" };
  const { dayStatus, today, next, minutesUntilNext } = readLifeSchedule(
    npc.role,
    current,
  );
  const { minuteOfDay } = readLifeCalendar(current);
  const name = npc.name;
  const activity: Activity =
    dayStatus === "active"
      ? npc.role === "office"
        ? {
            code: "office-coordinating-meetings",
            vi: "Đang làm việc: Lý Mai đang điều phối lịch họp của văn phòng.",
          }
        : {
            code: "factory-checking-labels",
            vi: "Đang làm việc: Quản ca Lâm đang kiểm tra nhãn trên các thùng giấy.",
          }
      : dayStatus === "off"
        ? {
            code: "day-off",
            vi: `Hôm nay là ngày nghỉ theo lịch làm việc của ${name}.`,
          }
        : dayStatus === "upcoming"
          ? {
              code: "preparing",
              vi: `${name} đang chuẩn bị cho ca làm việc hôm nay.`,
            }
          : today && minuteOfDay < today.endMinuteOfDay + 60
            ? {
                code: "lunch-break",
                vi: `Nghỉ trưa: ${name} đã kết thúc ca buổi sáng và đang nghỉ trưa.`,
              }
            : {
                code: "off-shift",
                vi: `${name} đã kết thúc ca làm việc hôm nay.`,
              };
  const appointment: Appointment =
    dayStatus === "active" && today
      ? { status: "now", session: today, minutesUntil: 0 }
      : { status: "next", session: next, minutesUntil: minutesUntilNext };
  return {
    state: "ready",
    npc,
    interaction: "unchanged",
    activity,
    appointment,
  };
}

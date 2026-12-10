import {
  lifeRoles,
  type LifeCharacter,
} from "../../../packages/core/life-character.ts";
import { readLifeCalendar } from "../../../packages/core/life-clock.ts";
import { restaurantInvitation } from "../../../packages/core/life-restaurant-invitation.ts";
import {
  readLifeSchedule,
  type LifeScheduleStatus,
} from "../../../packages/core/life-schedule.ts";
import { loadLifeClock } from "./life-clock-storage.ts";
import { readRestaurantInvitation } from "./life-restaurant-invitation-storage.ts";

type Scope = Readonly<{
  mode: unknown;
  destination: unknown;
  world: unknown;
  role: unknown;
  preview: unknown;
}>;
type CalendarDinner = Readonly<{
  state: "planned" | "arrival" | "expired";
  day: number;
  startMinuteOfDay: number;
  endMinuteOfDay: number;
}>;
export type LifePhoneCalendar =
  | { state: "unavailable" }
  | Readonly<{
      state: "ready";
      day: number;
      minuteOfDay: number;
      schedule: LifeScheduleStatus;
      dinner?: CalendarDinner;
    }>;

/** Read the existing Life calendar. Opening the phone is not a game action. */
export function readLifePhoneCalendar(
  scope: Scope | undefined,
  storage: Pick<Storage, "getItem">,
): LifePhoneCalendar {
  if (
    scope?.mode !== "life" ||
    scope.destination !== "china" ||
    scope.preview !== true ||
    typeof scope.world !== "string" ||
    typeof scope.role !== "string" ||
    !Object.hasOwn(lifeRoles, scope.role)
  ) {
    return { state: "unavailable" };
  }
  // Existing readers accept a wider storage facade. Deny writes here even
  // if a future helper starts mutating data.
  const readOnly = {
    getItem: (key: string) => storage.getItem(key),
    setItem: () => {
      throw new Error("The Life phone calendar is read-only.");
    },
  };
  const clockScope = { destination: "china", world: scope.world } as const;
  const loaded = loadLifeClock(clockScope, readOnly);
  if (loaded.state !== "saved") return { state: "unavailable" };
  const { day, minuteOfDay } = readLifeCalendar(loaded.clock);
  const role = scope.role as LifeCharacter["role"];
  const summary = {
    state: "ready",
    day,
    minuteOfDay,
    schedule: readLifeSchedule(role, loaded.clock),
  } as const;
  if (role !== "logistics") return summary;
  // The existing restaurant reader classifies the agreed arrival window.
  // This does not imply the player is at the restaurant: it only asks that
  // source for its read-only view. The phone never forwards mutation intents.
  const invitation = readRestaurantInvitation(
    {
      mode: "life",
      destination: "china",
      world: restaurantInvitation.restaurant,
      role,
      preview: true,
    },
    readOnly,
  );
  if (
    invitation.state !== "planned" &&
    invitation.state !== "arrival" &&
    invitation.state !== "expired"
  )
    return summary;
  // Avoid displaying an invitation classified against a newer clock than
  // the displayed shift when another tab updates the canonical clock.
  const current = loadLifeClock(clockScope, readOnly);
  if (
    current.state !== "saved" ||
    current.clock.elapsedMinutes !== loaded.clock.elapsedMinutes
  )
    return { state: "unavailable" };
  return {
    ...summary,
    dinner: {
      state: invitation.state,
      day: invitation.record.day,
      startMinuteOfDay: invitation.record.minuteOfDay,
      endMinuteOfDay: restaurantInvitation.endsAt,
    },
  };
}

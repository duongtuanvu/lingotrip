import {
  createLifeClock,
  decodeLifeClock,
  LIFE_MINUTES_PER_DAY,
  readLifeCalendar,
  type LifeClock,
} from "./life-clock.ts";
import {
  decodeMarketAppointment,
  marketAppointment,
  readMarketAppointment,
  type MarketAppointmentInput,
  type MarketAppointmentRecord,
} from "./life-market-appointment.ts";
import { lifeRestaurantHours } from "./life-place-hours.ts";

export const restaurantInvitation = {
  npc: marketAppointment.npc,
  market: marketAppointment.world,
  restaurant: lifeRestaurantHours.target,
  startsAt: 18 * 60 + 30,
  endsAt: 19 * 60 + 15,
} as const;

type DatedMeeting = Extract<MarketAppointmentRecord, { slot: unknown }>;
export type RestaurantInvitationSource = Readonly<
  Pick<DatedMeeting, "sourceDay" | "day" | "slot" | "rescheduled">
>;
export type RestaurantInvitationOffer = Readonly<{
  source: RestaurantInvitationSource;
  day: number;
  minuteOfDay: typeof restaurantInvitation.startsAt;
}>;
export type RestaurantInvitationRecord = RestaurantInvitationOffer &
  Readonly<{
    version: 1;
    stage: "planned" | "declined" | "cancelled";
    decidedAt: number;
  }>;
export type RestaurantInvitationAction = Readonly<{
  type: "accept" | "decline" | "cancel";
  offer: RestaurantInvitationOffer;
}>;
export type RestaurantInvitationScope = MarketAppointmentInput["scope"];
export type RestaurantInvitationView =
  | { state: "unavailable" }
  | { state: "offered"; offer: RestaurantInvitationOffer }
  | {
      state: "planned" | "arrival" | "declined" | "cancelled" | "expired";
      record: RestaurantInvitationRecord;
    };

const maxDinnerDay =
  Math.floor(
    (Number.MAX_SAFE_INTEGER - restaurantInvitation.endsAt) /
      LIFE_MINUTES_PER_DAY,
  ) + 1;
const validDay = (day: unknown): day is number =>
  typeof day === "number" &&
  Number.isSafeInteger(day) &&
  day >= 1 &&
  day <= maxDinnerDay;

function record(raw: unknown): Record<string, unknown> | undefined {
  return raw !== null && typeof raw === "object" && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : undefined;
}

function exactKeys(row: Record<string, unknown>, keys: readonly string[]) {
  return (
    Object.keys(row).length === keys.length &&
    keys.every((key) => Object.hasOwn(row, key))
  );
}

function sourceFromMeeting({
  sourceDay,
  day,
  slot,
  rescheduled,
}: DatedMeeting): RestaurantInvitationSource {
  return { sourceDay, day, slot, rescheduled };
}

function decodeOffer(
  row: Record<string, unknown>,
): RestaurantInvitationOffer | undefined {
  const source = record(row.source);
  if (
    !source ||
    !exactKeys(source, ["sourceDay", "day", "slot", "rescheduled"]) ||
    !validDay(row.day) ||
    row.minuteOfDay !== restaurantInvitation.startsAt
  )
    return;
  const meeting = decodeMarketAppointment({
    ...source,
    version: 1,
    stage: "met",
  });
  if (!meeting || meeting.stage !== "met" || row.day < meeting.day) return;
  return {
    source: sourceFromMeeting(meeting),
    day: row.day,
    minuteOfDay: restaurantInvitation.startsAt,
  };
}

function toAbsolute(day: number, minute: number) {
  return (day - 1) * LIFE_MINUTES_PER_DAY + minute;
}

function offerFromClock(
  source: RestaurantInvitationSource,
  clock: LifeClock,
): RestaurantInvitationOffer | undefined {
  if (
    restaurantInvitation.startsAt < lifeRestaurantHours.opensAt ||
    restaurantInvitation.endsAt > lifeRestaurantHours.closesAt
  )
    return;
  const today = readLifeCalendar(clock);
  const day =
    today.day + (today.minuteOfDay < restaurantInvitation.startsAt ? 0 : 1);
  if (!validDay(day)) return;
  return { source, day, minuteOfDay: restaurantInvitation.startsAt };
}

function sameSource(
  first: RestaurantInvitationSource,
  second: RestaurantInvitationSource,
) {
  return (
    first.sourceDay === second.sourceDay &&
    first.day === second.day &&
    first.slot === second.slot &&
    first.rescheduled === second.rescheduled
  );
}

function sameOffer(
  first: RestaurantInvitationOffer | undefined,
  second: RestaurantInvitationOffer,
) {
  return (
    !!first &&
    sameSource(first.source, second.source) &&
    first.day === second.day &&
    first.minuteOfDay === second.minuteOfDay
  );
}

export function decodeLifeRestaurantInvitation(
  raw: unknown,
): RestaurantInvitationRecord | undefined {
  const row = record(raw);
  if (
    !row ||
    !exactKeys(row, [
      "version",
      "source",
      "day",
      "minuteOfDay",
      "stage",
      "decidedAt",
    ]) ||
    row.version !== 1 ||
    (row.stage !== "planned" &&
      row.stage !== "declined" &&
      row.stage !== "cancelled") ||
    typeof row.decidedAt !== "number" ||
    !Number.isSafeInteger(row.decidedAt) ||
    row.decidedAt < 0
  )
    return;
  const offer = decodeOffer(row);
  if (
    !offer ||
    row.decidedAt < toAbsolute(offer.source.day, offer.source.slot) ||
    !sameOffer(
      offerFromClock(offer.source, createLifeClock(row.decidedAt)),
      offer,
    )
  )
    return;
  return { version: 1, ...offer, stage: row.stage, decidedAt: row.decidedAt };
}

function verifiedMeeting(
  scope: RestaurantInvitationScope,
  appointment: MarketAppointmentInput | undefined,
) {
  if (
    scope.mode !== "life" ||
    scope.destination !== "china" ||
    scope.role !== "logistics" ||
    scope.preview !== true ||
    (scope.world !== restaurantInvitation.market &&
      scope.world !== restaurantInvitation.restaurant) ||
    !appointment?.scope
  )
    return;
  const clock = decodeLifeClock(appointment.clock);
  if (!clock) return;
  const meeting = readMarketAppointment(appointment);
  if (
    meeting.state !== "met" ||
    meeting.record.stage !== "met" ||
    clock.elapsedMinutes < toAbsolute(meeting.record.day, meeting.record.slot)
  )
    return;
  return { clock, source: sourceFromMeeting(meeting.record) };
}

/** Only a genuine already-attended I08 meeting can lead to a dinner invitation. */
export function readLifeRestaurantInvitation(
  scope: RestaurantInvitationScope,
  appointment: MarketAppointmentInput | undefined,
  raw: unknown,
): RestaurantInvitationView {
  const evidence = verifiedMeeting(scope, appointment);
  if (!evidence) return { state: "unavailable" };
  if (raw === null) {
    if (scope.world !== restaurantInvitation.market)
      return { state: "unavailable" };
    const offer = offerFromClock(evidence.source, evidence.clock);
    return offer ? { state: "offered", offer } : { state: "unavailable" };
  }
  const saved = decodeLifeRestaurantInvitation(raw);
  if (
    !saved ||
    !sameSource(evidence.source, saved.source) ||
    evidence.clock.elapsedMinutes < saved.decidedAt
  )
    return { state: "unavailable" };
  if (saved.stage !== "planned") return { state: saved.stage, record: saved };

  const now = evidence.clock.elapsedMinutes;
  if (now >= toAbsolute(saved.day, restaurantInvitation.endsAt))
    return { state: "expired", record: saved };
  if (
    scope.world === restaurantInvitation.restaurant &&
    now >= toAbsolute(saved.day, saved.minuteOfDay)
  )
    return { state: "arrival", record: saved };
  return { state: "planned", record: saved };
}

/** Consent is an explicit market action. The caller verifies current Sun proximity. */
export function advanceLifeRestaurantInvitation(
  scope: RestaurantInvitationScope,
  appointment: MarketAppointmentInput | undefined,
  raw: unknown,
  action: unknown,
  nearSun: boolean,
): RestaurantInvitationRecord | undefined {
  if (scope.world !== restaurantInvitation.market || nearSun !== true) return;
  const command = record(action);
  const terms = record(command?.offer);
  if (
    !command ||
    !exactKeys(command, ["type", "offer"]) ||
    !terms ||
    !exactKeys(terms, ["source", "day", "minuteOfDay"])
  )
    return;
  const approval = decodeOffer(terms);
  const view = readLifeRestaurantInvitation(scope, appointment, raw);
  if (
    view.state === "offered" &&
    sameOffer(approval, view.offer) &&
    (command.type === "accept" || command.type === "decline")
  ) {
    const clock = decodeLifeClock(appointment?.clock);
    if (!clock) return;
    return {
      version: 1,
      ...view.offer,
      stage: command.type === "accept" ? "planned" : "declined",
      decidedAt: clock.elapsedMinutes,
    };
  }
  if (view.state === "planned" && command.type === "cancel") {
    const { source, day, minuteOfDay } = view.record;
    if (sameOffer(approval, { source, day, minuteOfDay }))
      return { ...view.record, stage: "cancelled" };
  }
}

import {
  marketAppointment,
  readMarketAppointment,
  type MarketAppointmentInput,
} from "../../../packages/core/life-market-appointment.ts";
import {
  decodeLifeClock,
  readLifeCalendar,
} from "../../../packages/core/life-clock.ts";
import {
  planNpcPath,
  pulseNpcPath,
  type NpcPath,
} from "../../../packages/core/npc-path.ts";
import {
  distance,
  type Point,
  type World,
} from "../../../packages/core/world.ts";
import { safeMarketMeetingPose } from "./life-market-meeting-position.ts";

type Destination = "post" | "meeting";
type Journey = Readonly<{
  at: Point;
  destination: Destination;
  elapsed: number;
  path?: NpcPath;
}>;

/** Leave an attended NPC at the meeting until the same original window ends. */
export function desiredMarketMeetingPlace(
  input: MarketAppointmentInput | undefined,
): Destination {
  if (!input) return "post";
  const view = readMarketAppointment(input);
  if (view.state === "window") return "meeting";
  if (view.state !== "met" || view.record.stage !== "met") return "post";
  const clock = decodeLifeClock(input.clock);
  if (!clock) return "post";
  const current = readLifeCalendar(clock);
  return current.day === view.record.day &&
    current.minuteOfDay >= view.record.slot &&
    current.minuteOfDay < view.record.slot + marketAppointment.duration
    ? "meeting"
    : "post";
}

export function startMarketMeetingMotion(home: Point): Journey {
  return { at: { ...home }, destination: "post", elapsed: 0 };
}

/** Same original actor, bounded motion. A paused or blocked frame cannot publish a new collider. */
export function stepMarketMeetingMotion(
  base: World,
  home: Point,
  player: Point,
  state: Journey,
  want: Destination,
  delta: number,
  paused: boolean,
): Readonly<{ journey: Journey; world?: World; settledAtMeeting: boolean }> {
  const target = want === "meeting" ? marketAppointment.actor : home;
  const settled = (next: Journey) =>
    want === "meeting" && !next.path && distance(next.at, target) < 1e-6;
  if (paused) return { journey: state, settledAtMeeting: settled(state) };
  if (distance(state.at, target) < 1e-6) {
    const journey =
      state.path || state.destination !== want
        ? { at: state.at, destination: want, elapsed: 0 }
        : state;
    return { journey, settledAtMeeting: settled(journey) };
  }
  let journey = state;
  if (state.destination !== want || !state.path) {
    const path = planNpcPath(
      base,
      marketAppointment.npc,
      state.at,
      target,
      1.2,
    );
    if (!path) return { journey: state, settledAtMeeting: false };
    journey = { at: state.at, destination: want, elapsed: 0, path };
  }
  const step =
    journey.path &&
    pulseNpcPath(journey.path, base, journey.elapsed, delta, { player });
  if (!step || step.state === "blocked" || step.state === "paused")
    return { journey, settledAtMeeting: false };
  const world = safeMarketMeetingPose(base, step.at, player);
  if (!world) return { journey, settledAtMeeting: false };
  journey = {
    ...journey,
    at: step.at,
    elapsed: step.elapsedMs,
    path: step.state === "arrived" ? undefined : journey.path,
  };
  return { journey, world, settledAtMeeting: settled(journey) };
}

import { lifeRainRouteReading } from "../language/life-rain-route-card.ts";
import { lifeDongchengRainSite } from "./life-weather-sites.ts";
import rawCard from "../../content/events/beijing/life-rain-route-card.json" with { type: "json" };
import { decodeLifeClock } from "./life-clock.ts";
import { readLifeWeather } from "./life-weather.ts";
import {
  compileWorldEvent,
  restoreWorldEvent,
  worldEventRun,
} from "./world-events.ts";
import { distance, type Point } from "./world.ts";

export const lifeRainCard = {
  objectId: "dyn:life-rain-route-card",
  exercise: lifeRainRouteReading.id,
  recipient: lifeDongchengRainSite.id,
  world: lifeDongchengRainSite.world,
  shelter: lifeDongchengRainSite.waitingPoint,
  card: { x: 1.65, y: 5.2 },
  session: "life-china-dongcheng",
  cooldown: rawCard.cooldownTicks,
} as const;
const definition = compileWorldEvent(rawCard, {
  assets: new Set(["tasting-card"]),
  items: new Set(),
  exercises: new Set([lifeRainCard.exercise]),
});
type Scope = Parameters<typeof readLifeWeather>[0];
type Live = Readonly<{
  scope: Scope;
  clock: unknown;
  busy: boolean;
  actor?: { id: string; world: string; settled: boolean; at: Point };
  previousFinish?: number;
}>;
type Input = Parameters<ReturnType<typeof worldEventRun>["accept"]>[0];
type ScheduledInput = Extract<Input, { kind: "schedule" | "advance" }>;
export function readLifeRainCardContext(input: Live) {
  const { scope, actor, previousFinish } = input;
  if (
    scope.world !== lifeRainCard.world ||
    input.busy !== false ||
    actor?.id !== lifeRainCard.recipient ||
    actor.world !== scope.world ||
    actor.settled !== true ||
    !Number.isFinite(actor.at?.x) ||
    !Number.isFinite(actor.at?.y) ||
    distance(actor.at, lifeRainCard.shelter) > 0.05
  )
    return;
  const clock = decodeLifeClock(input.clock);
  const weather = readLifeWeather(scope, clock);
  if (!clock || weather?.condition !== "rain") return;
  return {
    instance: weather.episode
      .replace("life-weather:v1:beijing:", "rain-card-")
      .replace(":", "-"),
    context: {
      world: scope.world,
      tick: clock.elapsedMinutes,
      flags: ["rain-at-bus-shelter"],
      busy: false,
      ...(previousFinish !== undefined ? { previousFinish } : {}),
    } satisfies ScheduledInput["context"],
  };
}

export function restoreLifeRainCardJournal(saved: unknown) {
  return definition
    ? restoreWorldEvent(definition, lifeRainCard.session, saved)
    : undefined;
}

export function openLifeRainCard(input: Live, saved?: unknown) {
  if (!definition) return;
  const eligible = readLifeRainCardContext(input);
  if (!eligible) return;
  if (saved !== undefined) {
    const restored = restoreLifeRainCardJournal(saved);
    if (restored?.snapshot().instance === eligible.instance)
      return { run: restored, ...eligible };
    return;
  }
  const run = worldEventRun(
    definition,
    eligible.instance,
    lifeRainCard.session,
  );
  if (
    !run.accept({ kind: "validate" }) ||
    !run.accept({ kind: "schedule", context: eligible.context }) ||
    !run.accept({ kind: "advance", context: eligible.context })
  )
    return;
  return { run, ...eligible };
}

type CardAction =
  | { kind: "read" }
  | { kind: "answer"; option: string }
  | { kind: "return" }
  | { kind: "decline" };

export function signalLifeRainCard(
  run: ReturnType<typeof worldEventRun>,
  input: Live,
  near: Point | undefined,
  action: CardAction,
) {
  const current = readLifeRainCardContext(input);
  if (!current || run.snapshot().instance !== current.instance) return false;
  if (action.kind === "decline") return run.accept({ kind: "cancel" });
  if (!near || !Number.isFinite(near.x) || !Number.isFinite(near.y))
    return false;

  const target =
    action.kind === "return" ? lifeRainCard.shelter : lifeRainCard.card;
  if (distance(near, target) > 1.1) return false;
  if (
    action.kind === "answer" &&
    action.option !== lifeRainRouteReading.correct
  )
    return false;
  return run.accept({
    kind: "signal",
    context: current.context,
    signal: action.kind === "answer" ? "correct-answer" : "interaction",
    ref:
      action.kind === "answer"
        ? lifeRainCard.exercise
        : action.kind === "return"
          ? lifeRainCard.recipient
          : lifeRainCard.objectId,
  });
}

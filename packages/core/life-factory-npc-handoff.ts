import { decodeLifeClock, readLifeCalendar } from "./life-clock.ts";
import { lifeFactory } from "./life-factory-world.ts";
import { readLifeSchedule } from "./life-schedule.ts";
import { distance, type Point } from "./world.ts";

type Scope = Readonly<{ mode: string; destination: string }>;
export type FactoryNpcRegion =
  | typeof lifeFactory.world
  | typeof lifeFactory.street;
export type FactoryNpcTransfer = Readonly<{
  npcId: typeof lifeFactory.supervisor;
  from: FactoryNpcRegion;
  to: FactoryNpcRegion;
  portalId: typeof lifeFactory.exit | typeof lifeFactory.door;
  target: Point;
  entrance: Point;
}>;

const arrivalRadius = 0.12;
const supported = (scope: Scope) =>
  scope.mode === "life" && scope.destination === "china";
const isRegion = (world: unknown): world is FactoryNpcRegion =>
  world === lifeFactory.world || world === lifeFactory.street;

/** Only this optional weekday outing takes Lâm out of the training room. */
export function factoryNpcDesiredRegion(
  clock: unknown,
): FactoryNpcRegion | undefined {
  const current = decodeLifeClock(clock);
  if (!current) return;
  const { minuteOfDay } = readLifeCalendar(current);
  const { dayStatus } = readLifeSchedule("factory", current);
  return dayStatus === "finished" &&
    minuteOfDay >= 13 * 60 &&
    minuteOfDay < 13 * 60 + 30
    ? lifeFactory.street
    : lifeFactory.world;
}

/**
 * Call on scene load, not from a clock update. Supply observedRegion only if
 * the same rendered actor remains observed across a rebuild. An unobserved
 * actor's region may instead be derived on load; invalid time defaults inside.
 */
export function loadFactoryNpcRegion(
  scope: Scope,
  clock: unknown,
  observedRegion?: FactoryNpcRegion,
): FactoryNpcRegion | undefined {
  if (!supported(scope)) return;
  if (isRegion(observedRegion)) return observedRegion;
  return factoryNpcDesiredRegion(clock) ?? lifeFactory.world;
}

/** Determine the visible portal route without changing the actor's region. */
export function readFactoryNpcTransfer(
  scope: Scope,
  clock: unknown,
  region: FactoryNpcRegion,
  observedWorld: string,
  paused = false,
): FactoryNpcTransfer | undefined {
  if (
    !supported(scope) ||
    !isRegion(region) ||
    region !== observedWorld ||
    paused
  )
    return;
  const to = factoryNpcDesiredRegion(clock);
  if (!to || to === region) return;
  const inside = region === lifeFactory.world;
  return {
    npcId: lifeFactory.supervisor,
    from: region,
    to,
    portalId: inside ? lifeFactory.exit : lifeFactory.door,
    target: {
      ...(inside ? lifeFactory.approaches.exit : lifeFactory.doorstep),
    },
    entrance: {
      ...(inside ? lifeFactory.doorstep : lifeFactory.approaches.exit),
    },
  };
}

/**
 * Commit the sole region after the observed actor reaches the right portal.
 * Recompute intent so an expired/paused movement cannot transfer after a
 * clock change. Caller owns the actual walked position and render lifecycle.
 */
export function finishFactoryNpcTransfer(
  scope: Scope,
  clock: unknown,
  region: FactoryNpcRegion,
  observedWorld: string,
  arrival: Readonly<{ portalId: string; at: Point }>,
  paused = false,
): FactoryNpcTransfer | undefined {
  const live = readFactoryNpcTransfer(
    scope,
    clock,
    region,
    observedWorld,
    paused,
  );
  if (
    !live ||
    arrival.portalId !== live.portalId ||
    !Number.isFinite(arrival.at.x) ||
    !Number.isFinite(arrival.at.y) ||
    distance(arrival.at, live.target) > arrivalRadius
  )
    return;
  return live;
}

import type { LifeWeather } from "../../../packages/core/life-weather.ts";
import {
  planNpcPath,
  pulseNpcPath,
  type NpcPath,
} from "../../../packages/core/npc-path.ts";
import {
  canStand,
  distance,
  type Point,
  type World,
} from "../../../packages/core/world.ts";

export const streetRainActor = {
  world: "dongcheng",
  id: "li",
  shelter: "bus-stop-sign",
  waitingPoint: { x: 2.6, y: 5.4 },
  nearbyPlayer: { x: 2, y: 5.1 },
  home: { x: 10.7, y: 5.7 },
  homePlayer: { x: 10.7 + 0.95, y: 5.7 },
} as const;

/** Only replace the authored walker, leaving Lâm and all portals untouched. */
export function positionStreetRainActor(
  world: World,
  next: Point,
): World | undefined {
  if (
    world.id !== streetRainActor.world ||
    !world.navigation ||
    !Number.isFinite(next.x) ||
    !Number.isFinite(next.y)
  )
    return;
  const actor = world.entities.find(
    (e) => e.id === streetRainActor.id && e.kind === "npc",
  );
  if (!actor) return;
  if (distance(actor, next) < 1e-6) return world;
  const footprints = { ...world.navigation.footprints };
  const footprint = footprints[actor.id];
  delete footprints[actor.id];
  if (
    !canStand(
      {
        ...world,
        navigation: { ...world.navigation, footprints },
        entities: world.entities.filter((e) => e !== actor),
      },
      next,
    )
  )
    return;
  if (footprint) {
    const dx = next.x - actor.x;
    const dy = next.y - actor.y;
    footprints[actor.id] = {
      left: footprint.left + dx,
      right: footprint.right + dx,
      top: footprint.top + dy,
      bottom: footprint.bottom + dy,
    };
  }
  const approaches = { ...world.navigation.approaches };
  delete approaches[actor.id];
  const candidate = {
    ...world,
    navigation: { ...world.navigation, footprints, approaches },
    entities: world.entities.map((e) => (e === actor ? { ...e, ...next } : e)),
  };
  const approach =
    distance(next, streetRainActor.waitingPoint) < 1e-6
      ? streetRainActor.nearbyPlayer
      : distance(next, streetRainActor.home) < 1e-6
        ? streetRainActor.homePlayer
        : undefined;
  if (approach && canStand(candidate, approach))
    approaches[actor.id] = { ...approach };
  return candidate;
}

type Move = Readonly<{
  point: Point;
  goal?: Point;
  path?: NpcPath;
  elapsed: number;
  retryMs?: number;
}>;

export function moveStreetRainActor(
  world: World,
  home: Point,
  phase: LifeWeather | undefined,
  player: Point,
  old: Move,
  dt: number,
  paused: boolean,
): Readonly<{ motion: Move; world?: World }> {
  if (paused || world.id !== streetRainActor.world) return { motion: old };
  const goal =
    phase?.condition === "rain" ? streetRainActor.waitingPoint : home;
  if (distance(old.point, goal) < 1e-6) {
    return { motion: old.path ? { point: old.point, elapsed: 0 } : old };
  }
  if (
    old.goal &&
    distance(goal, old.goal) < 1e-6 &&
    old.retryMs &&
    old.retryMs > 0
  )
    return {
      motion: {
        ...old,
        retryMs: Math.max(0, old.retryMs - Math.max(0, Math.min(100, dt || 0))),
      },
    };
  const motion =
    old.path && old.goal && distance(goal, old.goal) < 1e-6
      ? old
      : {
          point: old.point,
          goal,
          elapsed: 0,
          path: planNpcPath(world, streetRainActor.id, old.point, goal, 1.38),
        };
  if (!motion.path) return { motion: { ...motion, retryMs: 750 } };
  const pulse = pulseNpcPath(motion.path, world, motion.elapsed, dt, {
    player,
  });
  if (!pulse || pulse.state === "blocked" || pulse.state === "paused")
    return { motion };
  const proposed = positionStreetRainActor(world, pulse.at);
  if (!proposed || !canStand(proposed, player)) return { motion };
  return {
    world: proposed,
    motion: {
      point: pulse.at,
      goal,
      elapsed: pulse.elapsedMs,
      path: pulse.state === "arrived" ? undefined : motion.path,
    },
  };
}

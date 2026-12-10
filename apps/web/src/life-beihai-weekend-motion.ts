import { beihaiWeekend as walk } from "../../../packages/core/life-beihai-weekend.ts";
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

type Pose = Readonly<{
  at: Point;
  goal?: Point;
  path?: NpcPath;
  elapsed: number;
}>;
export const initialBeihaiWalkPose = (): Pose => ({
  at: walk.start,
  elapsed: 0,
});

export function projectBeihaiWalker(base: World, next: Point) {
  if (
    base.id !== walk.world ||
    !base.navigation ||
    !Number.isFinite(next.x) ||
    !Number.isFinite(next.y)
  )
    return;
  const source = base.entities.find(
    (e) => e.id === walk.npc && e.kind === "npc",
  );
  if (!source) return;
  if (distance(next, source) < 1e-6) return base;
  const footprints = { ...base.navigation.footprints };
  const previous = footprints[source.id];
  delete footprints[source.id];
  if (
    !canStand(
      {
        ...base,
        navigation: { ...base.navigation, footprints },
        entities: base.entities.filter((e) => e !== source),
      },
      next,
    )
  )
    return;
  if (previous) {
    const dx = next.x - source.x,
      dy = next.y - source.y;
    footprints[source.id] = {
      left: previous.left + dx,
      right: previous.right + dx,
      top: previous.top + dy,
      bottom: previous.bottom + dy,
    };
  }
  const approaches = { ...base.navigation.approaches };
  delete approaches[source.id];
  const world = {
    ...base,
    navigation: { ...base.navigation, footprints, approaches },
    entities: base.entities.map((e) => (e === source ? { ...e, ...next } : e)),
  };
  if (
    distance(next, walk.arrival) < 1e-6 &&
    canStand(world, walk.arrivalApproach)
  ) {
    approaches[source.id] = { ...walk.arrivalApproach };
    approaches[walk.lookout] = { ...walk.arrivalApproach };
  }
  return world;
}

export function moveBeihaiWalker(
  base: World,
  old: Pose,
  player: Point,
  deltaMs: number,
  follow: boolean,
  paused: boolean,
): Readonly<{ pose: Pose; world?: World }> {
  if (paused || base.id !== walk.world) return { pose: old };
  const goal = follow ? walk.arrival : walk.start;
  if (distance(old.at, goal) < 1e-6)
    return { pose: old.path ? { at: old.at, elapsed: 0 } : old };
  const path =
    old.path && old.goal && distance(old.goal, goal) < 1e-6
      ? old.path
      : planNpcPath(base, walk.npc, old.at, goal, 1.24);
  if (!path) return { pose: old };
  const used = path === old.path ? old.elapsed : 0;
  const step = pulseNpcPath(path, base, used, deltaMs, { player });
  if (!step || step.state === "blocked" || step.state === "paused")
    return { pose: { ...old, goal, path, elapsed: used } };
  const world = projectBeihaiWalker(base, step.at);
  if (!world || !canStand(world, player))
    return { pose: { ...old, goal, path, elapsed: used } };
  return {
    pose: {
      at: step.at,
      goal,
      elapsed: step.elapsedMs,
      path: step.state === "arrived" ? undefined : path,
    },
    world,
  };
}

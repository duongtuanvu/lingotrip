import { canStand, distance, route, type Point, type World } from "./world.ts";

export type NpcTrack = Readonly<{
  points: readonly Point[];
  length: number;
  ms: number;
}>;

export function track(
  world: World,
  from: Point,
  to: Point,
  speed: number,
): NpcTrack | undefined {
  const points = [from, ...route(world, from, to)];
  if (
    distance(points.at(-1)!, to) > 0.05 ||
    points.some((point) => !canStand(world, point))
  )
    return;
  let length = 0;
  for (let i = 1; i < points.length; i++)
    length += distance(points[i - 1], points[i]);
  return length > 0.05
    ? { points, length, ms: (1000 * length) / speed }
    : undefined;
}

export function follow(path: NpcTrack, ms: number): Point {
  let remaining = Math.max(0, Math.min(1, ms / path.ms)) * path.length;
  for (let i = 1; i < path.points.length; i++) {
    const start = path.points[i - 1],
      end = path.points[i],
      length = distance(start, end);
    if (remaining <= length && length > 0)
      return {
        x: start.x + ((end.x - start.x) * remaining) / length,
        y: start.y + ((end.y - start.y) * remaining) / length,
      };
    remaining -= length;
  }
  return { ...path.points.at(-1)! };
}

export type NpcPath = Readonly<{
  worldId: string;
  actorId: string;
  track: NpcTrack;
}>;

type NpcPathView = Readonly<{
  state: "moving" | "arrived" | "blocked" | "paused";
  at: Point;
  elapsedMs: number;
}>;

const sweepStep = 0.04;
const actorClearance = 0.5;

function clearOfPlayer(a: Point, b: Point, player: Point) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const squared = dx * dx + dy * dy;
  const along =
    squared > 0
      ? Math.min(
          1,
          Math.max(
            0,
            ((player.x - a.x) * dx + (player.y - a.y) * dy) / squared,
          ),
        )
      : 0;
  return (
    distance(player, { x: a.x + along * dx, y: a.y + along * dy }) >=
    actorClearance
  );
}

function validPoint(p: Point) {
  return Number.isFinite(p.x) && Number.isFinite(p.y);
}

const withoutActor = (world: World, actorId: string): World => ({
  ...world,
  entities: world.entities.filter(({ id }) => id !== actorId),
});

function clearSegment(world: World, from: Point, to: Point, player?: Point) {
  if (player && !clearOfPlayer(from, to, player)) return false;
  const count = Math.max(1, Math.ceil(distance(from, to) / sweepStep));
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    if (
      !canStand(world, {
        x: from.x + (to.x - from.x) * t,
        y: from.y + (to.y - from.y) * t,
      })
    )
      return false;
  }
  return true;
}

/** Plan one finite walk; exclude only the actor's own footprint. */
export function planNpcPath(
  world: World,
  actorId: string,
  from: Point,
  destination: Point,
  tilesPerSecond: number,
): NpcPath | undefined {
  if (
    !actorId ||
    !validPoint(from) ||
    !validPoint(destination) ||
    !Number.isFinite(tilesPerSecond) ||
    tilesPerSecond < 0.2 ||
    tilesPerSecond > 4
  )
    return;
  const surface = withoutActor(world, actorId);
  if (!canStand(surface, from) || !canStand(surface, destination)) return;
  const planned = track(surface, from, destination, tilesPerSecond);
  if (!planned || distance(planned.points.at(-1)!, destination) > 1e-6) return;
  for (let i = 1; i < planned.points.length; i++)
    if (!clearSegment(surface, planned.points[i - 1], planned.points[i]))
      return;
  return { worldId: world.id, actorId, track: planned };
}

/** Validate each corner and each swept segment against current obstacles. */
function clearPathStep(
  world: World,
  path: NpcTrack,
  fromMs: number,
  toMs: number,
  player?: Point,
) {
  // Check the actual polyline, not a diagonal between start and end when
  // a frame spans a bend. At most one bounded frame advances per pulse.
  const startLength = (fromMs / path.ms) * path.length;
  const endLength = (toMs / path.ms) * path.length;
  let length = 0;
  let last = follow(path, fromMs);
  for (let i = 1; i < path.points.length; i++) {
    length += distance(path.points[i - 1], path.points[i]);
    if (length <= startLength) continue;
    if (length >= endLength) break;
    const corner = path.points[i];
    if (!clearSegment(world, last, corner, player)) return false;
    last = corner;
  }
  return clearSegment(world, last, follow(path, toMs), player);
}

/** A blocked or paused pulse never consumes elapsed time or teleports. */
export function pulseNpcPath(
  path: NpcPath,
  world: World,
  elapsedMs: number,
  deltaMs: number,
  { paused, player }: Readonly<{ paused?: boolean; player?: Point }> = {},
): NpcPathView | undefined {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0 || elapsedMs > path.track.ms)
    return;
  const at = follow(path.track, elapsedMs);
  if (world.id !== path.worldId || (player && !validPoint(player)))
    return { state: "blocked", at, elapsedMs };
  if (elapsedMs === path.track.ms) return { state: "arrived", at, elapsedMs };
  if (paused || !Number.isFinite(deltaMs) || deltaMs <= 0)
    return { state: "paused", at, elapsedMs };
  const next = Math.min(path.track.ms, elapsedMs + Math.min(deltaMs, 100));
  if (
    !clearPathStep(
      withoutActor(world, path.actorId),
      path.track,
      elapsedMs,
      next,
      player,
    )
  )
    return { state: "blocked", at, elapsedMs };
  return {
    state: next === path.track.ms ? "arrived" : "moving",
    at: follow(path.track, next),
    elapsedMs: next,
  };
}

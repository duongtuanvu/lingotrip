import { canStand, type Point, type World } from "./world.ts";
import { track, follow } from "./npc-path.ts";

const helpDurationMs = 3200;

export type NpcActivity = "working" | "walking" | "resting" | "helping";

type Routine = Readonly<{
  work: Point;
  rest: Point;
  workMs: number;
  restMs: number;
  tilesPerSecond: number;
}>;

/** The map owns this actor clock. It never reads wall time or generates dialogue. */
export function npcRoutine(
  world: World,
  definition: Routine,
  saved?: unknown,
  restoreHelping = true,
) {
  const spec = structuredClone(definition);
  if (
    ![spec.workMs, spec.restMs, spec.tilesPerSecond].every(Number.isFinite) ||
    spec.workMs < 250 ||
    spec.workMs > 60_000 ||
    spec.restMs < 250 ||
    spec.restMs > 60_000 ||
    spec.tilesPerSecond < 0.2 ||
    spec.tilesPerSecond > 4 ||
    !canStand(world, spec.work) ||
    !canStand(world, spec.rest)
  )
    return;
  const out = track(world, spec.work, spec.rest, spec.tilesPerSecond);
  const back = track(world, spec.rest, spec.work, spec.tilesPerSecond);
  if (!out || !back) return;
  const restStart = spec.workMs + out.ms;
  const backStart = restStart + spec.restMs;
  const loop = backStart + back.ms;
  const signature = JSON.stringify([
    world.id,
    spec.work.x,
    spec.work.y,
    spec.rest.x,
    spec.rest.y,
    spec.workMs,
    spec.restMs,
    spec.tilesPerSecond,
  ]);
  let clock = 0,
    helping = 0;
  if (saved && typeof saved === "object") {
    const data = saved as Record<string, unknown>;
    if (
      data.version === 1 &&
      data.signature === signature &&
      typeof data.elapsedMs === "number" &&
      Number.isFinite(data.elapsedMs) &&
      data.elapsedMs >= 0 &&
      data.elapsedMs < loop &&
      typeof data.helpingMs === "number" &&
      Number.isFinite(data.helpingMs) &&
      data.helpingMs >= 0 &&
      data.helpingMs <= helpDurationMs
    ) {
      clock = data.elapsedMs;
      if (restoreHelping) helping = data.helpingMs;
    }
  }
  function view(): Readonly<{ activity: NpcActivity; at: Point }> {
    const base =
      clock < spec.workMs
        ? { activity: "working" as const, at: { ...spec.work } }
        : clock < restStart
          ? {
              activity: "walking" as const,
              at: follow(out!, clock - spec.workMs),
            }
          : clock < backStart
            ? { activity: "resting" as const, at: { ...spec.rest } }
            : {
                activity: "walking" as const,
                at: follow(back!, clock - backStart),
              };
    return helping > 0 ? { ...base, activity: "helping" } : base;
  }
  return {
    view,
    workElapsed: () =>
      helping === 0 && clock < spec.workMs ? clock : undefined,
    snapshot: () => ({
      version: 1,
      signature,
      elapsedMs: clock,
      helpingMs: helping,
    }),
    advance(delta: number, blocked = false) {
      if (blocked || !Number.isFinite(delta) || delta <= 0) return view();
      let step = Math.min(delta, 100);
      if (helping > 0) {
        const used = Math.min(helping, step);
        helping -= used;
        step -= used;
      }
      clock = (clock + step) % loop;
      return view();
    },
    react(event: "market-tasting-opened") {
      if (event === "market-tasting-opened") helping = helpDurationMs;
      return view();
    },
  };
}

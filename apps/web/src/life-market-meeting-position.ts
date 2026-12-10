import { marketAppointment } from "../../../packages/core/life-market-appointment.ts";
import {
  canStand,
  distance,
  type Point,
  type World,
} from "../../../packages/core/world.ts";

/** Preserve the original worker and authoritative position, not a new NPC. */
export function positionMarketMeetingSun(base: World, at: Point): World {
  const { world, npc, actor, player } = marketAppointment;
  if (
    base.id !== world ||
    !base.navigation ||
    !Number.isFinite(at.x) ||
    !Number.isFinite(at.y)
  )
    return base;
  const original = base.entities.find((e) => e.id === npc && e.kind === "npc");
  if (!original || distance(at, original) < 1e-6) return base;
  const dx = at.x - original.x,
    dy = at.y - original.y;
  const footprints = { ...base.navigation.footprints };
  const footprint = footprints[npc];
  if (footprint)
    footprints[npc] = {
      left: footprint.left + dx,
      right: footprint.right + dx,
      top: footprint.top + dy,
      bottom: footprint.bottom + dy,
    };
  const approaches = { ...base.navigation.approaches };
  if (distance(at, actor) < 1e-6) approaches[npc] = { ...player };
  else delete approaches[npc];
  return {
    ...base,
    entities: base.entities.map((e) =>
      e === original ? { ...e, x: at.x, y: at.y } : e,
    ),
    navigation: { ...base.navigation, footprints, approaches },
  };
}

/** Reject a moving collider before it can displace the player. */
export function safeMarketMeetingPose(base: World, at: Point, player: Point) {
  const next = positionMarketMeetingSun(base, at);
  return canStand(next, player) ? next : undefined;
}

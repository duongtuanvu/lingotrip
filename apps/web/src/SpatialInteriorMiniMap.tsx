import { useMemo, type Ref } from "react";
import type {
  Entity,
  NavigationRect,
  Point,
  World,
} from "../../../packages/core/world.ts";
import {
  spatialInteriorMarkerTransform,
  spatialInteriorMiniMapModel,
} from "./spatial-interior-minimap.ts";

export { spatialInteriorMarkerTransform } from "./spatial-interior-minimap.ts";

const rect = (bounds: NavigationRect) => ({
  x: bounds.left,
  y: bounds.top,
  width: bounds.right - bounds.left,
  height: bounds.bottom - bounds.top,
});

export function SpatialInteriorMiniMap({
  world,
  position,
  marker,
  objective,
  visibleDynamic,
}: {
  world: World;
  position?: Point;
  marker?: Ref<SVGGElement>;
  objective?: string;
  visibleDynamic?: readonly Entity[];
}) {
  const plan = useMemo(
    () => spatialInteriorMiniMapModel(world, objective, visibleDynamic),
    [world, objective, visibleDynamic],
  );
  if (!plan) return null;
  const origin =
    position &&
    position.x >= 0 &&
    position.x <= plan.width &&
    position.y >= 0 &&
    position.y <= plan.height
      ? spatialInteriorMarkerTransform(position)
      : undefined;
  const radius = Math.min(
    0.54,
    Math.max(0.26, Math.min(plan.width, plan.height) / 21),
  );
  return (
    <svg
      className="mini"
      viewBox={`0 0 ${plan.width} ${plan.height}`}
      aria-hidden="true"
      focusable="false"
      overflow="hidden"
      data-spatial-interior-minimap={plan.id}
    >
      {/* The dark canvas is not a path. Only actual navigation regions light up. */}
      <rect
        width={plan.width}
        height={plan.height}
        rx=".34"
        fill="#172b34"
        stroke="#8db9ae"
        strokeWidth=".18"
      />
      {plan.walkable.map((region, index) => (
        <rect
          key={index}
          {...rect(region)}
          fill="#628c81"
          data-spatial-interior-walkable={index}
        />
      ))}
      {plan.footprints.map(({ id, bounds }) => (
        <rect
          key={id}
          {...rect(bounds)}
          fill="#172532"
          stroke="#9cafac"
          strokeWidth=".1"
          data-spatial-interior-footprint={id}
        />
      ))}
      {plan.portals.map(({ id, x, y }) => (
        <rect
          key={id}
          x={x - radius}
          y={y - radius}
          width={radius * 2}
          height={radius * 2}
          rx={radius * 0.25}
          fill="#a5e9ff"
          stroke="#132733"
          strokeWidth=".12"
          data-spatial-interior-portal={id}
        />
      ))}
      {plan.npcs.map(({ id, x, y }) => (
        <circle
          key={id}
          cx={x}
          cy={y}
          r={radius * 0.72}
          fill="#ffd087"
          stroke="#432e16"
          strokeWidth=".1"
          data-spatial-interior-npc={id}
        />
      ))}
      {plan.objective && (
        <circle
          cx={plan.objective.x}
          cy={plan.objective.y}
          r={radius * 1.65}
          fill="none"
          stroke="#fff0b7"
          strokeWidth=".23"
          data-spatial-interior-objective={plan.objective.id}
        />
      )}
      <g
        ref={marker}
        transform={origin}
        visibility={origin ? "visible" : "hidden"}
        data-spatial-interior-player=""
      >
        <circle r={radius * 1.4} fill="#fff8e8" opacity=".22" />
        <circle
          r={radius * 0.93}
          fill="#fff8e8"
          stroke="#164f48"
          strokeWidth=".16"
        />
      </g>
    </svg>
  );
}

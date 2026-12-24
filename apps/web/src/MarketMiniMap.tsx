import { useMemo, type Ref } from "react";
import { worldById } from "../../../packages/core/content.ts";
import type {
  Entity,
  NavigationRect,
  Point,
} from "../../../packages/core/world.ts";
import { designMarketFloor, marketFloor } from "./market-floor-plan.ts";

const regions = [
  ["main", marketFloor.mainAisle],
  ["north", marketFloor.northAisle],
  ["west", marketFloor.westLink],
  ["east", marketFloor.eastLink],
  ["service", marketFloor.service],
] as const;

const rect = (r: NavigationRect) => ({
  x: r.left,
  y: r.top,
  width: r.right - r.left,
  height: r.bottom - r.top,
});

export const marketMarkerTransform = ({ x, y }: Point) =>
  `translate(${x.toFixed(3)} ${y.toFixed(3)})`;

export function MarketMiniMap({
  position,
  marker,
  mixedFood = false,
  objective,
  dynamic,
}: {
  position?: Point;
  mixedFood?: boolean;
  marker: Ref<SVGGElement>;
  objective?: string;
  dynamic: Entity[];
}) {
  const world = useMemo(
    () =>
      designMarketFloor(
        worldById.get("market")!,
        window.location.search,
        mixedFood,
      ),
    [mixedFood],
  );
  const walkable = world.navigation!.walkable[0];
  const footprints = Object.entries(world.navigation!.footprints).filter(
    ([, r]) => (r.right - r.left) * (r.bottom - r.top) >= 0.69,
  );
  const gate = world.entities.find((e) => e.id === "back-hutong")!;
  const seller = world.entities.find((e) => e.id === "sun")!;
  const goal = objective
    ? (world.entities.find((e) => e.id === objective) ??
      dynamic.find((e) => e.id === objective))
    : undefined;
  return (
    <svg
      className="mini"
      viewBox={`0 0 ${world.width} ${world.height}`}
      aria-hidden="true"
      data-market-minimap=""
    >
      <rect
        width={world.width}
        height={world.height}
        rx="1.25"
        fill="#a9d8ef"
        stroke="#ffffff"
        strokeWidth=".27"
      />
      <rect
        {...rect(walkable)}
        rx=".48"
        fill="#cfeaf6"
        data-market-walkable=""
      />
      {regions.map(([name, bounds]) => (
        <rect
          key={name}
          {...rect(bounds)}
          data-market-region={name}
          rx=".16"
          fill={name === "service" ? "#f1d9b4" : "#fff6df"}
        />
      ))}
      {footprints.map(([id, bounds]) => (
        <rect
          key={id}
          {...rect(bounds)}
          data-market-building={id}
          rx=".12"
          fill="#d3bfa0"
          stroke="#a98c66"
          strokeWidth=".12"
        />
      ))}
      <rect
        x={gate.x - 0.45}
        y={gate.y - 0.45}
        width=".9"
        height=".9"
        rx=".13"
        fill="#2484cf"
        data-market-portal={gate.id}
      />
      <circle
        cx={seller.x}
        cy={seller.y}
        r=".38"
        fill="#ff7f50"
        data-market-npc={seller.id}
      />
      {goal && (
        <circle
          cx={goal.x}
          cy={goal.y}
          r=".68"
          fill="none"
          stroke="#e2930f"
          strokeWidth=".35"
          data-market-objective={goal.id}
        />
      )}
      <g
        ref={marker}
        transform={position ? marketMarkerTransform(position) : undefined}
        visibility={position ? "visible" : "hidden"}
        data-market-player=""
      >
        <circle r="1.02" fill="#6b4bd0" opacity=".23" />
        <circle r=".62" fill="#6b4bd0" stroke="#ffffff" strokeWidth=".24" />
      </g>
    </svg>
  );
}

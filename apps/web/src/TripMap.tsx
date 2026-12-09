import { useState } from "react";
import {
  experiences,
  type Experience,
} from "../../../packages/core/experiences.ts";
import { worldById } from "../../../packages/core/content.ts";
import type { Entity } from "../../../packages/core/world.ts";
import type { Profile } from "../../../packages/core/profile.ts";

const beijingCoords: Record<string, [number, number, string]> = {
  "pek-arrivals": [47, 132, "Sân bay"],
  dongzhimen: [131, 132, "Ga"],
  dongcheng: [217, 132, "Đông Thành"],
  hutong: [186, 73, "Hutong"],
  hotel: [277, 91, "Khách sạn"],
  restaurant: [113, 28, "Quán ăn"],
  market: [243, 25, "Chợ"],
  convenience: [325, 145, "Tiện lợi"],
  beihai: [210, 202, "Bắc Hải"],
  palace: [309, 216, "Cố Cung"],
};
const londonCoords: typeof beijingCoords = {
  "london-tube": [92, 120, "Ga London"],
  "london-cafe": [272, 120, "Quán cà phê"],
};

export function TripMap({
  profile,
  experience = experiences.beijing,
  questWorldId,
  onPortal,
}: {
  profile: Profile;
  experience?: Experience;
  questWorldId?: string;
  onPortal?: (portal: Entity) => void;
}) {
  const [selectedId, setSelectedId] = useState(profile.world);
  const coords = experience.id === "beijing" ? beijingCoords : londonCoords;
  const nodes = experience.worlds.flatMap((w) =>
    coords[w.id] ? [[w, coords[w.id]] as const] : [],
  );
  const edges = nodes.flatMap(([w, a]) =>
    w.entities.flatMap((e) =>
      e.target && coords[e.target] && w.id < e.target
        ? [[w.id + ":" + e.target, a, coords[e.target]] as const]
        : [],
    ),
  );
  const currentWorld = worldById.get(profile.world);
  const selectedWorld =
    experience.worlds.find((w) => w.id === selectedId) ?? currentWorld;
  const directPortal =
    selectedWorld && currentWorld && selectedWorld.id !== currentWorld.id
      ? currentWorld.entities.find(
          (e) => e.kind === "portal" && e.target === selectedWorld.id,
        )
      : undefined;

  return (
    <div className="trip-map-wrap">
      <svg
        className="trip-map"
        viewBox="0 0 368 246"
        role="img"
        aria-label={`Sơ đồ kết nối ${nodes.length} khu tham quan ${experience.region}, không theo tỷ lệ`}
      >
        <rect
          x="1"
          y="1"
          width="366"
          height="244"
          rx="14"
          fill="#f4efe2"
          stroke="#d5cbb8"
          strokeWidth="1.5"
        />
        <path
          d="M23 176Q81 170 131 184T217 222 344 177"
          fill="none"
          stroke="#cce4de"
          strokeWidth="16"
          strokeLinecap="round"
          opacity=".75"
        />
        {edges.map(([k, a, b]) => (
          <line
            key={k}
            x1={a[0]}
            y1={a[1]}
            x2={b[0]}
            y2={b[1]}
            stroke="#8cb8af"
            strokeWidth="2"
            strokeDasharray="5 3"
          />
        ))}
        {nodes.map(([w, [x, y, short]]) => {
          const isHere =
            profile.world === w.id ||
            (profile.world === "hotel-guest-room" && w.id === "hotel") ||
            (profile.world === "dongzhimen-train-vestibule" &&
              w.id === "dongzhimen");
          const isVisited = profile.visited.includes(w.id);
          const isQuest = questWorldId === w.id;
          const isSelected = selectedWorld?.id === w.id;
          return (
            <g
              key={w.id}
              className="trip-map-node"
              onClick={() => setSelectedId(w.id)}
            >
              <title>{w.title}</title>
              {(isHere || isSelected) && (
                <circle
                  cx={x}
                  cy={y}
                  r={isHere ? 13 : 11}
                  fill={isHere ? "#d46b3e" : "#1c6e63"}
                  opacity=".2"
                />
              )}
              {isQuest && !isHere && (
                <circle
                  cx={x}
                  cy={y}
                  r="10"
                  fill="none"
                  stroke="#d46b3e"
                  strokeWidth="1.6"
                  strokeDasharray="3 2"
                />
              )}
              <circle
                cx={x}
                cy={y}
                r="6.5"
                fill={isHere ? "#d46b3e" : isVisited ? "#1c6e63" : "#ffffff"}
                stroke={isHere ? "#8e3a18" : "#1c6e63"}
                strokeWidth="2"
              />
              <text
                x={x}
                y={y + 19}
                textAnchor="middle"
                fill="#1c2a36"
                fontSize="10.5"
                fontWeight={isHere || isSelected ? "700" : "600"}
              >
                {short}
              </text>
            </g>
          );
        })}
      </svg>
      {selectedWorld && (
        <div className="trip-map-detail">
          <div>
            <strong>{selectedWorld.title}</strong>
            <small>
              {selectedWorld.id === profile.world
                ? "Bạn đang ở đây"
                : profile.visited.includes(selectedWorld.id)
                  ? "Đã từng ghé"
                  : "Chưa khám phá"}
              {questWorldId === selectedWorld.id ? " · Mục tiêu nhiệm vụ" : ""}
            </small>
          </div>
          {directPortal && onPortal && (
            <button
              type="button"
              className="primary"
              style={{ marginTop: 0 }}
              aria-label={"Đi ngay: " + directPortal.label}
              onClick={() => onPortal(directPortal)}
            >
              {directPortal.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

import {
  experiences,
  type Experience,
} from "../../../packages/core/experiences.ts";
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
}: {
  profile: Profile;
  experience?: Experience;
}) {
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
  return (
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
        rx="13"
        fill="#1e372f"
        stroke="#4a6758"
      />
      <path
        d="M23 176Q81 170 131 184T217 222 344 177"
        fill="none"
        stroke="#4a7771"
        strokeWidth="16"
        opacity=".4"
      />
      {edges.map(([k, a, b]) => (
        <line
          key={k}
          x1={a[0]}
          y1={a[1]}
          x2={b[0]}
          y2={b[1]}
          stroke="#8cad97"
          strokeWidth="1.7"
          strokeDasharray="5 3"
        />
      ))}
      {nodes.map(([w, [x, y, short]]) => (
        <g key={w.id}>
          <title>{w.title}</title>
          {profile.world === w.id && (
            <circle cx={x} cy={y} r="12" fill="#e9bd7c" opacity=".32" />
          )}
          <circle
            cx={x}
            cy={y}
            r="5"
            fill={profile.visited.includes(w.id) ? "#f5d79a" : "#8cad97"}
            stroke="#213b33"
            strokeWidth="1.3"
          />
          <text
            x={x}
            y={y + 17}
            textAnchor="middle"
            fill="#f4e6c4"
            fontSize="10"
          >
            {short}
          </text>
        </g>
      ))}
    </svg>
  );
}

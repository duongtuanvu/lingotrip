import { useState, type ReactNode } from "react";
import { worldById } from "../../../packages/core/content.ts";
import {
  distance,
  type Entity,
  type Point,
} from "../../../packages/core/world.ts";
import { normalizeWordSearch } from "../../../packages/language/search.ts";

const groups = [
  ["npc", "Nhân vật"],
  ["object", "Điểm khám phá"],
  ["portal", "Lối sang khu khác"],
] as const;

export function NearbyPanel({
  entities,
  position,
  worldId,
  interactions = [],
  questNpcId,
  onChoose,
  arrow,
}: {
  entities: readonly Entity[];
  position: Point;
  worldId?: string;
  interactions?: readonly string[];
  questNpcId?: string;
  onChoose: (entity: Entity) => void;
  arrow: ReactNode;
}) {
  const [query, setQuery] = useState("");
  const normalized = normalizeWordSearch(query);
  const visited = new Set(interactions);
  const targets = entities
    .filter(
      (entity) => entity.label && groups.some(([kind]) => kind === entity.kind),
    )
    .sort(
      (a, b) =>
        Number(b.id === questNpcId) - Number(a.id === questNpcId) ||
        distance(a, position) - distance(b, position),
    );
  const matching = targets.filter(({ label, role }) =>
    normalizeWordSearch([label, role].filter(Boolean).join(" ")).includes(
      normalized,
    ),
  );
  return (
    <>
      {targets.length >= 6 && (
        <label className="filter-word study-search">
          Tìm điểm quanh đây
          <input
            type="search"
            value={query}
            placeholder="Tên điểm hoặc vai trò nhân vật"
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      )}
      {!matching.length && (
        <p role="status">
          {normalized
            ? "Không tìm thấy điểm phù hợp. Bạn hãy thử từ khác."
            : "Khu này chưa có điểm tương tác."}
        </p>
      )}
      {groups.map(([kind, title]) => {
        const entries = matching.filter((entity) => entity.kind === kind);
        if (!entries.length) return null;
        return (
          <section
            key={kind}
            className="nearby-section"
            aria-labelledby={"nearby-" + kind}
          >
            <h3 id={"nearby-" + kind}>{title}</h3>
            <ul className="nearby">
              {entries.map((entity) => {
                const isQuest = entity.id === questNpcId;
                const seen =
                  worldId !== undefined &&
                  visited.has(worldId + "-" + entity.id);
                const destination =
                  entity.kind === "portal" && entity.target
                    ? worldById.get(entity.target)?.title
                    : undefined;
                const subtitle = entity.role || destination;
                const action =
                  kind === "npc"
                    ? "Nói chuyện"
                    : kind === "portal"
                      ? "Đi qua"
                      : "Xem";
                return (
                  <li key={entity.id}>
                    <button
                      type="button"
                      aria-label={entity.label}
                      onClick={() => onChoose(entity)}
                    >
                      <span className="nearby-row-text">
                        <span className="nearby-row-title">{entity.label}</span>
                        {(subtitle || isQuest || seen) && (
                          <span className="nearby-row-meta">
                            {subtitle && <span>{subtitle}</span>}
                            {isQuest && (
                              <span className="nearby-tag quest">Mục tiêu</span>
                            )}
                            {seen && !isQuest && (
                              <span className="nearby-tag done">Đã gặp</span>
                            )}
                          </span>
                        )}
                      </span>
                      <span className="nearby-action" aria-hidden="true">
                        {action}
                        {arrow}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}

import { useState, type ReactNode } from "react";
import {
  distance,
  type Entity,
  type Point,
} from "../../../packages/core/world.ts";
import { normalizeWordSearch } from "../../../packages/language/search.ts";

const groups = [
  ["object", "Điểm khám phá"],
  ["npc", "Nhân vật"],
  ["portal", "Lối sang khu khác"],
] as const;

export function NearbyPanel({
  entities,
  position,
  onChoose,
  arrow,
}: {
  entities: readonly Entity[];
  position: Point;
  onChoose: (entity: Entity) => void;
  arrow: ReactNode;
}) {
  const [query, setQuery] = useState("");
  const normalized = normalizeWordSearch(query);
  const targets = entities
    .filter(
      (entity) => entity.label && groups.some(([kind]) => kind === entity.kind),
    )
    .sort((a, b) => distance(a, position) - distance(b, position));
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
              {entries.map((entity) => (
                <li key={entity.id}>
                  <button type="button" onClick={() => onChoose(entity)}>
                    <span>{entity.label}</span>
                    {arrow}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}

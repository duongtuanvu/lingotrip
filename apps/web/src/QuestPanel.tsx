import { worldById } from "../../../packages/core/content.ts";
import type { Entity } from "../../../packages/core/world.ts";
import {
  nextGoal,
  progressCount,
  questPath,
  routes,
  type QuestProgress,
} from "../../../packages/language/quests.ts";

export function QuestPanel({
  progress,
  world,
  onSelect,
  onGuide,
  ready,
  storageOk,
}: {
  progress: QuestProgress;
  world: string;
  onSelect: (id: string) => void;
  onGuide: (entity: Entity) => void;
  ready: boolean;
  storageOk: boolean;
}) {
  const next = nextGoal(progress);
  const destination = next && worldById.get(next.goal.world);
  const contact = destination?.entities.find((e) => e.id === next?.goal.npc);
  const path = next ? questPath(world, next.goal.world) : [];
  const target = world === destination?.id ? contact : path[0];
  return (
    <>
      <p>
        Chọn một tuyến và hoàn thành từng cuộc hội thoại để nhận huy hiệu. Bạn
        có thể đổi tuyến mà không mất tiến độ đã có.
      </p>
      {!storageOk && (
        <p role="status">Tiến độ nhiệm vụ chỉ lưu trong phiên này.</p>
      )}
      {next && destination && contact && (
        <section className="quest-current" aria-label="Mục tiêu đang làm">
          <h3>{next.route.title}</h3>
          <p>
            <strong>
              Mục tiêu {next.index + 1}/{next.route.goals.length}:
            </strong>{" "}
            {next.goal.text}
          </p>
          <p>
            Gặp <strong>{contact.label}</strong> tại {destination.title}.
          </p>
          {path.length > 0 && (
            <div className="quest-steps" aria-label="Lộ trình gợi ý">
              {path.map((e, i) => (
                <span key={e.id} className="quest-step-chip">
                  {i > 0 ? "→ " : ""}
                  {worldById.get(e.target!)?.title}
                </span>
              ))}
            </div>
          )}
          {target && (
            <button
              className="primary quest-go"
              type="button"
              disabled={!ready}
              onClick={() => onGuide(target)}
            >
              {world === destination.id ? "Gặp " + contact.label : target.label}
            </button>
          )}
        </section>
      )}
      <ul className="quest-routes">
        {routes.map((route) => {
          const done = progressCount(progress, route.id);
          const earned = done === route.goals.length;
          const active = progress.active === route.id;
          return (
            <li key={route.id} className="word-card">
              <h3>{route.title}</h3>
              <p>{route.description}</p>
              <progress
                aria-label={"Tiến độ: " + route.title}
                value={done}
                max={route.goals.length}
              />
              <p>
                <strong>
                  {done}/{route.goals.length} mục tiêu
                </strong>
              </p>
              {earned ? (
                <p className="quest-reward">
                  <strong>Huy hiệu:</strong> {route.reward}
                </p>
              ) : active ? (
                <p className="small">Bạn đang theo tuyến này.</p>
              ) : (
                <button
                  type="button"
                  aria-label={"Chọn tuyến " + route.title}
                  onClick={() => onSelect(route.id)}
                >
                  {done ? "Tiếp tục tuyến" : "Bắt đầu tuyến"}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

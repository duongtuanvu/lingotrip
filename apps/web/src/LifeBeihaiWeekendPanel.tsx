import {
  beihaiWeekend as walk,
  type BeihaiWeekendAction,
  type readBeihaiWeekend,
} from "../../../packages/core/life-beihai-weekend.ts";

type WeekendView = ReturnType<typeof readBeihaiWeekend>;

export function LifeBeihaiWeekendPanel({
  at,
  view,
  pending,
  error,
  onAction,
  onClose,
}: {
  at: typeof walk.npc | typeof walk.lookout;
  view: WeekendView;
  pending: boolean;
  error?: string;
  onAction: (action: BeihaiWeekendAction) => void;
  onClose: () => void;
}) {
  if (view.state === "offered" && at !== walk.npc) return null;

  const line =
    view.state === "offered"
      ? walk.offer
      : view.state === "completed"
        ? walk.finish
        : undefined;

  const button = (label: string, action: BeihaiWeekendAction) => (
    <button type="button" disabled={pending} onClick={() => onAction(action)}>
      {label}
    </button>
  );

  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label="Dạo hồ Bắc Hải cuối tuần"
      aria-busy={pending}
    >
      <h2>Dạo hồ Bắc Hải cuối tuần</h2>
      {line && (
        <>
          <p lang="zh-CN">{line.zh}</p>
          <p lang="zh-Latn">{line.pinyin}</p>
          <details>
            <summary>Xem bản dịch tiếng Việt</summary>
            <p>{line.vi}</p>
          </details>
        </>
      )}
      {view.state === "offered" &&
        (view.canAccept ? (
          <>
            {button("Đi dạo cùng Marta", {
              type: "accept",
              at: walk.npc,
              week: view.week,
            })}
            {button("Từ chối lời mời", {
              type: "dismiss",
              at: walk.npc,
              week: view.week,
            })}
          </>
        ) : (
          <p role="status">Bạn hãy đến gần Marta để trả lời lời mời.</p>
        ))}
      {view.state === "walking" && (
        <>
          {at === walk.lookout && view.canComplete ? (
            button("Xác nhận đã tới điểm ngắm hồ", {
              type: "complete",
              at: walk.lookout,
              week: view.week,
            })
          ) : (
            <p role="status">
              {at === walk.lookout
                ? "Bạn hãy đợi Marta đến điểm ngắm hồ rồi xác nhận."
                : "Bạn hãy đi dọc bờ hồ và gặp Marta tại điểm ngắm hồ."}
            </p>
          )}
          {button("Dừng buổi đi dạo", {
            type: "dismiss",
            at: walk.npc,
            week: view.week,
          })}
        </>
      )}
      {view.state === "completed" && (
        <p role="status">Bạn đã đi dạo cùng Marta đến điểm ngắm hồ.</p>
      )}
      {view.state === "dismissed" && (
        <p role="status">Bạn đã bỏ qua buổi đi dạo cuối tuần này.</p>
      )}
      {(view.state === "closed" || view.state === "expired") && (
        <p role="status">Hiện không còn trong giờ đi dạo cùng Marta.</p>
      )}
      {view.state === "paused" && (
        <p role="status">Bạn hãy hoàn tất việc đang làm rồi quay lại.</p>
      )}
      {view.state === "unavailable" && (
        <p role="status">Chưa thể mở buổi đi dạo. Bạn hãy thử lại sau.</p>
      )}
      {error && <p role="status">{error}</p>}
      <button type="button" disabled={pending} onClick={onClose}>
        Quay lại công viên
      </button>
    </section>
  );
}

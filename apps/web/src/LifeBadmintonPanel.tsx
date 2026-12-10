import {
  lifeBadmintonInvite,
  lifeBadmintonRallies,
  lifeBadmintonReturnCue,
  type LifeBadmintonSession,
} from "./life-beihai-badminton.ts";

export function LifeBadmintonPanel({
  open,
  session,
  canReturn,
  onStart,
  onReturn,
  onRest,
  onClose,
}: {
  open: boolean;
  session?: LifeBadmintonSession;
  canReturn: boolean;
  onStart: () => void;
  onReturn: () => void;
  onRest: () => void;
  onClose: () => void;
}) {
  const cue = session?.side && lifeBadmintonReturnCue[session.side];
  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label="Tập cầu lông ở Bắc Hải"
    >
      <h2>Cầu lông cùng Lâm Ninh</h2>
      {!session ? (
        <>
          <p>
            <span lang="zh-Hans">{lifeBadmintonInvite.zh}</span>{" "}
            <span lang="zh-Latn">({lifeBadmintonInvite.pinyin})</span>
            <br />
            {lifeBadmintonInvite.vi}
          </p>
          <p>
            Sân mở từ 08:00 đến trước 19:00 theo giờ trong game. Bạn có thể tập
            miễn phí hoặc tiếp tục đi dạo.
          </p>
          <button type="button" disabled={!open} onClick={onStart}>
            Bắt đầu tập
          </button>
        </>
      ) : session.phase === "playing" && cue ? (
        <>
          <p role="status">
            Lượt {session.rallyIndex + 1}/{lifeBadmintonRallies.length}.{" "}
            {session.outcome === "returned" ? "Bạn vừa trả cầu qua lưới. " : ""}
            {session.outcome === "missed-zone"
              ? "Cú vừa rồi chưa trúng điểm đón. "
              : ""}
            Bạn đã trả được {session.score} lượt.
          </p>
          <p>
            <span lang="zh-Hans">{cue.zh}</span>{" "}
            <span lang="zh-Latn">({cue.pinyin})</span>
            <br />
            {cue.vi} Hãy chọn vạch sáng trên sân hoặc dùng phím di chuyển.
          </p>
          <button type="button" disabled={!canReturn} onClick={onReturn}>
            Trả cầu
          </button>
          <button type="button" onClick={onRest}>
            Nghỉ tại đây
          </button>
        </>
      ) : (
        <p role="status">
          {session.phase === "rested"
            ? "Bạn đã kết thúc buổi tập để nghỉ. "
            : "Bạn đã hoàn thành buổi tập. "}
          Bạn đã trả được {session.score}/{lifeBadmintonRallies.length} lượt.
        </p>
      )}
      {session?.phase !== "playing" && (
        <button type="button" onClick={onClose}>
          Đóng
        </button>
      )}
    </section>
  );
}

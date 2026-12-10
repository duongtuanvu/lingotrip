import { lifeRainRouteReading as reading } from "../../../packages/language/life-rain-route-card.ts";

export function LifeRainCardPanel({
  stage,
  wrong,
  pending,
  failed,
  canReturn,
  onReturn,
  onAnswer,
  onDecline,
  onClose,
}: {
  stage: "reading" | "return" | "completed" | "cancelled";
  wrong: boolean;
  pending: boolean;
  failed: boolean;
  canReturn: boolean;
  onReturn: () => void;
  onAnswer: (option: string) => void;
  onDecline: () => void;
  onClose: () => void;
}) {
  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label="Thẻ chỉ đường của Lý Văn"
      aria-busy={pending}
    >
      <h2>Thẻ chỉ đường của Lý Văn</h2>
      {stage === "reading" && (
        <>
          <p lang="zh-CN">{reading.zh}</p>
          <p lang="zh-Latn">{reading.pinyin}</p>
          <p>{reading.prompt}</p>
          {reading.options.map(({ id, text }) => (
            <button
              key={id}
              type="button"
              disabled={pending}
              onClick={() => onAnswer(id)}
            >
              {text}
            </button>
          ))}
          {wrong && (
            <p role="status">
              Bạn hãy đọc lại lời nhắn rồi thử chọn lại. {reading.explanation}
            </p>
          )}
          <details>
            <summary>Xem bản dịch tiếng Việt</summary>
            <p>{reading.translation}</p>
          </details>
        </>
      )}
      {stage === "return" && (
        <p role="status">
          Bạn đã xác định đúng người nhận. Hãy trả tấm thẻ chỉ đường cho Lý Văn
          đang đứng cạnh nhà chờ xe buýt.
        </p>
      )}
      {stage === "return" && canReturn && (
        <button type="button" disabled={pending} onClick={onReturn}>
          Trả thẻ cho Lý Văn
        </button>
      )}
      {failed && (
        <p role="status">
          Chưa thực hiện được. Hãy đứng gần mục tiêu và thử lại khi trời vẫn
          đang mưa.
        </p>
      )}
      {(stage === "reading" || stage === "return") && (
        <button type="button" disabled={pending} onClick={onDecline}>
          Không nhận việc
        </button>
      )}
      {stage === "completed" && (
        <p role="status">
          Bạn đã trả tấm thẻ chỉ đường cho Lý Văn. Anh ấy cảm ơn bạn.
        </p>
      )}
      {stage === "cancelled" && (
        <p role="status">
          Bạn không nhận việc lần này. Bạn có thể tiếp tục dạo phố.
        </p>
      )}
      <button type="button" disabled={pending} onClick={onClose}>
        Đóng thẻ chỉ đường
      </button>
    </section>
  );
}

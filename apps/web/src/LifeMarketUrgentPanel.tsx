import { marketUrgentReading as copy } from "../../../packages/language/life-market-urgent.ts";
import type {
  MarketUrgentIntent,
  MarketUrgentPanelView,
} from "./life-market-urgent-session.ts";

export function LifeMarketUrgentPanel({
  at,
  view,
  pending,
  wrong,
  error,
  onIntent,
  onClose,
}: {
  at: "sun" | "packing-station";
  view: MarketUrgentPanelView;
  pending: boolean;
  wrong: boolean;
  error?: string;
  onIntent: (intent: MarketUrgentIntent) => void;
  onClose: () => void;
}) {
  if (!view || (view.state === "available" && at !== "sun")) return null;
  const active = view.state === "active" ? view : undefined;
  const button = (label: string, intent: MarketUrgentIntent) => (
    <button type="button" disabled={pending} onClick={() => onIntent(intent)}>
      {label}
    </button>
  );
  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label="Kiện hàng gấp ở chợ"
      aria-busy={pending}
    >
      <h2>Kiện hàng gấp ở chợ</h2>
      {view.state === "available" && (
        <>
          <p>
            Tôn Mỹ cần chuẩn bị thêm một kiện hàng. Bạn có thể nhận hoặc bỏ qua
            mà không ảnh hưởng đến kiện hàng trước.
          </p>
          {button("Nhận đơn gấp", { kind: "prepare" })}
          {button("Không nhận việc", { kind: "decline" })}
        </>
      )}
      {active && at === "sun" && (
        <>
          <p>
            {active.step === "handoff"
              ? "Bạn đã chọn đúng nhãn cho kiện hàng thứ hai."
              : "Bạn hãy đến bàn đóng gói để kiểm tra nhãn kiện hàng thứ hai."}
          </p>
          {active.step === "handoff" &&
            button("Bàn giao kiện thứ hai", { kind: "handback" })}
          {button("Không nhận việc", { kind: "decline" })}
        </>
      )}
      {active && at === "packing-station" && (
        <>
          {active.step === "inspect-parcel" &&
            button("Kiểm tra kiện hàng", { kind: "read" })}
          {active.step === "compare-label" && (
            <>
              <p lang="zh-CN">{copy.zh}</p>
              <p lang="zh-Latn">{copy.pinyin}</p>
              <p>Bạn cần dán nhãn màu gì lên kiện hàng thứ hai?</p>
              {copy.options.map(({ id, vi }) => (
                <button
                  key={id}
                  type="button"
                  disabled={pending}
                  onClick={() => onIntent({ kind: "answer", option: id })}
                >
                  {vi}
                </button>
              ))}
              {wrong && <p role="status">{copy.wrong} Bạn có thể chọn lại.</p>}
              <details>
                <summary>Xem bản dịch tiếng Việt</summary>
                <p>{copy.vi}</p>
              </details>
            </>
          )}
          {active.step === "handoff" && (
            <p>Hãy gặp Tôn Mỹ để bàn giao kiện hàng thứ hai.</p>
          )}
        </>
      )}
      {view.state === "paused" && (
        <p role="status">
          Đơn gấp tạm dừng. Bạn có thể tiếp tục việc đang làm trước.
        </p>
      )}
      {view.state === "expired" && (
        <p role="status">
          Đơn gấp hết giờ. Kiện hàng trước và tiền công của bạn không đổi.
        </p>
      )}
      {view.state === "completed" && (
        <p role="status">Tôn Mỹ đã nhận kiện hàng thứ hai và cảm ơn bạn.</p>
      )}
      {view.state === "cancelled" && (
        <p role="status">
          Bạn không nhận việc lần này. Ca làm và tiền công không đổi.
        </p>
      )}
      {error && <p role="status">{error}</p>}
      <button type="button" disabled={pending} onClick={onClose}>
        Quay lại chợ
      </button>
    </section>
  );
}

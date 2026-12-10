import { useState } from "react";
import type {
  MissedDepartureAction,
  readMissedDeparture,
} from "../../../packages/core/life-transit-missed-departure.ts";
import { missedDepartureReading as copy } from "../../../packages/language/life-transit-missed-departure.ts";

type Slot = { day: number; minuteOfDay: number };
function time(minute: number) {
  return `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
}
const label = (slot: Slot) => `Ngày ${slot.day} · ${time(slot.minuteOfDay)}`;
export function LifeTransitRecoveryPanel({
  at,
  view,
  pending,
  error,
  onAction,
  onClose,
}: {
  at: "train-board" | "he";
  view: ReturnType<typeof readMissedDeparture>;
  pending: boolean;
  error?: string;
  onAction: (action: MissedDepartureAction) => void;
  onClose: () => void;
}) {
  const [wrongFor, setWrongFor] = useState<string>();
  if (view.state === "closed") return null;
  const missed = view.state === "missed" ? view : undefined;
  const questionKey = missed
    ? `${label(missed.record.departure)}:${label(missed.next)}`
    : "";
  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label="Chuyến tàu mô phỏng"
      aria-busy={pending}
    >
      <h2>Chuyến tàu mô phỏng</h2>
      <p>{copy.disclosure}</p>
      {view.state === "unavailable" && (
        <p role="status">
          Chưa đọc được giờ chuyến tàu mô phỏng. Bạn vẫn có thể tiếp tục khám
          phá nhà ga.
        </p>
      )}
      {view.state === "available" && at === "train-board" && (
        <>
          <p>Chuyến kế tiếp trên bảng giờ: {label(view.next)}.</p>
          <button
            type="button"
            disabled={pending}
            onClick={() => onAction({ type: "pin", at, departure: view.next })}
          >
            Ghim chuyến {time(view.next.minuteOfDay)}
          </button>
        </>
      )}
      {view.state === "available" && at === "he" && (
        <p>Bạn có thể ghim một chuyến mô phỏng ở bảng giờ tàu.</p>
      )}
      {view.state === "pinned" && (
        <p role="status">
          Bạn đã ghim chuyến mô phỏng {label(view.record.departure)}.
        </p>
      )}
      {missed && (
        <>
          <p>Chuyến mô phỏng {label(missed.record.departure)} đã qua.</p>
          {at === "train-board" ? (
            <p>
              Hãy gặp nhân viên Hà tại sân ga để hỏi giờ chuyến mô phỏng tiếp
              theo.
            </p>
          ) : (
            <>
              <p lang="zh-CN">{copy.question.zh}</p>
              <p lang="zh-Latn">{copy.question.pinyin}</p>
              <p>{copy.question.vi}</p>
              <p lang="zh-CN">{copy.checkBoard.zh}</p>
              <p lang="zh-Latn">{copy.checkBoard.pinyin}</p>
              <p>{copy.checkBoard.vi}</p>
              <details>
                <summary>Xem lại giờ trên bảng mô phỏng</summary>
                <p>Chuyến tiếp theo: {label(missed.next)}.</p>
              </details>
              <button
                type="button"
                disabled={pending}
                onClick={() => setWrongFor(questionKey)}
              >
                {label(missed.record.departure)}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setWrongFor(undefined);
                  onAction({ type: "confirm", at, next: missed.next });
                }}
              >
                {label(missed.next)}
              </button>
              {wrongFor === questionKey && (
                <p role="status">
                  Khung giờ này đã qua. Bạn hãy kiểm tra lại cả ngày và giờ của
                  chuyến kế tiếp.
                </p>
              )}
            </>
          )}
        </>
      )}
      {(view.state === "pinned" || view.state === "missed") && (
        <button
          type="button"
          disabled={pending}
          onClick={() => onAction({ type: "dismiss", at })}
        >
          Bỏ qua lần này
        </button>
      )}
      {view.state === "confirmed" && (
        <p role="status">
          Bạn đã xác nhận giờ chuyến tàu mô phỏng tiếp theo: {label(view.next)}.
        </p>
      )}
      {view.state === "dismissed" && (
        <p role="status">
          Bạn đã bỏ qua tình huống này. Lối đi trong ga không thay đổi.
        </p>
      )}
      {error && <p role="status">{error}</p>}
      <button type="button" disabled={pending} onClick={onClose}>
        Đóng bảng giờ tàu
      </button>
    </section>
  );
}

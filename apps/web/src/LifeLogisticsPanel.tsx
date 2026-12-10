import { useRef, useState } from "react";
import {
  logisticsTargets,
  type LogisticsAction,
  type LogisticsContext,
} from "../../../packages/core/life-logistics-shift.ts";
import { marketParcelQuestion } from "../../../packages/language/market-parcel-label.ts";
import { applyLogistics, inspectLogistics } from "./life-logistics-storage.ts";

export function LifeLogisticsPanel({
  at,
  scope,
  storage,
  close,
  onProgress,
}: {
  at: "sun" | "packing-station";
  scope: LogisticsContext;
  storage: Pick<Storage, "getItem" | "setItem">;
  close: () => void;
  onProgress: () => void;
}) {
  const [shift, setShift] = useState(() => inspectLogistics(scope, storage));
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const isDesk = at === logisticsTargets.station;
  async function act(action: LogisticsAction) {
    if (pending.current || shift.state !== "open") return;
    pending.current = true;
    setBusy(true);
    try {
      const result = await applyLogistics(
        scope,
        action,
        shift.day,
        storage,
        navigator.locks,
      );
      setShift(inspectLogistics(scope, storage));
      onProgress();
      setNotice(
        result.state === "wrong-label"
          ? marketParcelQuestion.wrongFeedback
          : result.state === "unavailable"
            ? "Chưa lưu được buổi thực hành. Bạn có thể thử lại."
            : result.state === "closed"
              ? "Ca làm đã thay đổi. Bạn có thể gặp Tôn Mỹ trong ca tiếp theo."
              : "",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  const phase = shift.state === "open" ? shift.phase : undefined;
  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label="Thực hành logistics ở chợ"
    >
      <strong>
        {isDesk ? "Bàn đóng gói của chợ" : "Tôn Mỹ · Hướng dẫn bàn giao hàng"}
      </strong>
      <button type="button" disabled={busy} onClick={close}>
        Đóng
      </button>
      {shift.state === "closed" && (
        <p>
          Ca logistics diễn ra từ 08:00 đến 12:00, từ thứ Hai đến thứ Sáu theo
          giờ trong game.
        </p>
      )}
      {shift.state === "unavailable" && (
        <p>Chưa đọc được bản lưu công việc logistics.</p>
      )}
      {shift.state === "open" &&
        (phase === "handed-off" ? (
          <p>{marketParcelQuestion.done}</p>
        ) : isDesk ? (
          phase === "accepted" ? (
            <>
              <p>{marketParcelQuestion.prompt}</p>
              {marketParcelQuestion.options.map(({ id, zh }) => (
                <button
                  key={id}
                  type="button"
                  disabled={busy}
                  lang="zh-Hans"
                  onClick={() => void act({ type: "label", at, choice: id })}
                >
                  {zh}
                </button>
              ))}
            </>
          ) : (
            <p>
              {phase === "labeled"
                ? "盐 là muối. Bạn đã đóng gói một túi muối; hãy mang túi đến bàn giao cho Tôn Mỹ."
                : "Bạn hãy gặp Tôn Mỹ để nhận yêu cầu trước khi đóng gói."}
            </p>
          )
        ) : phase === "labeled" ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void act({ type: "handoff", at })}
          >
            Bàn giao một túi muối cho Tôn Mỹ
          </button>
        ) : phase === "accepted" ? (
          <p>
            Bạn hãy tới bàn đóng gói để chọn nhãn tiếng Trung cho một túi muối.
          </p>
        ) : (
          <>
            <p>
              Tôn Mỹ cần gửi một túi muối. Bạn có thể giúp cô ấy đóng gói và bàn
              giao túi muối.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void act({ type: "accept", at })}
            >
              Nhận yêu cầu đóng gói
            </button>
          </>
        ))}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}

import { useRef, useState } from "react";
import {
  logisticsTargets,
  type LogisticsContext,
  type LogisticsSpot,
} from "../../../packages/core/life-logistics-shift.ts";
import {
  advanceLogisticsException,
  dispatchException,
  inspectLogisticsException,
} from "./life-logistics-exception.ts";

export function LifeLogisticsExceptionPanel({
  at,
  scope,
  storage,
  disabled,
}: {
  at: LogisticsSpot;
  scope: LogisticsContext;
  storage: Pick<Storage, "getItem" | "setItem">;
  disabled: boolean;
}) {
  const [stage, setStage] = useState(() =>
    inspectLogisticsException(scope, storage),
  );
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  async function apply(
    action: Parameters<typeof advanceLogisticsException>[2],
    choice?: string,
  ) {
    if (pending.current || disabled) return;
    pending.current = true;
    setBusy(true);
    try {
      const result = await advanceLogisticsException(
        scope,
        at,
        action,
        choice,
        storage,
        navigator.locks,
      );
      setStage(inspectLogisticsException(scope, storage));
      setFeedback(
        result === "saved"
          ? ""
          : result === "ship" || result === "item"
            ? dispatchException.reports[result]
            : result === "weight"
              ? "Bạn hãy kiểm tra lại số đo: phiếu giao yêu cầu 500 g đường trắng."
              : "Chưa lưu được bước này. Bạn có thể mở lại mục công việc và thử lại.",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  if (!stage || (stage === "offered" && at !== logisticsTargets.npc))
    return null;
  if (stage === "approved" && at !== logisticsTargets.npc) return null;
  const inactive = busy || disabled;

  return (
    <section aria-label="Xử lý phiếu giao bị lệch">
      <p>
        <strong>Kiểm tra phiếu giao số 17</strong>
      </p>
      {stage === "offered" && (
        <button
          type="button"
          disabled={inactive}
          onClick={() => void apply("accept")}
        >
          Nhận phiếu cần kiểm tra
        </button>
      )}
      {stage === "accepted" &&
        (at !== logisticsTargets.station ? (
          <p>
            Tôn Mỹ nhờ bạn kiểm tra phiếu giao số 17. Hãy đến bàn đóng gói để so
            phiếu với nhãn cân dán trên túi.
          </p>
        ) : (
          <>
            <p>
              Phiếu giao:{" "}
              <span lang="zh-Hans">{dispatchException.requested}</span> (Một túi
              đường trắng, 500 g.)
            </p>
            <p>
              Nhãn cân trên túi:{" "}
              <span lang="zh-Hans">{dispatchException.actual}</span> (Một túi
              đường trắng, 250 g.)
            </p>
            <p>Bạn nói gì với người đóng gói để xử lý đơn này?</p>
            {dispatchException.corrections.map(({ id, zh, pinyin }) => (
              <button
                key={id}
                type="button"
                disabled={inactive}
                onClick={() => void apply("hold", id)}
              >
                <span lang="zh-Hans">{zh}</span>{" "}
                <small lang="zh-Latn">{pinyin}</small>
              </button>
            ))}
          </>
        ))}
      {stage === "held" && (
        <>
          <p>
            Phiếu giao đang tạm giữ. Người đóng gói đã thêm đường theo yêu cầu.
            Hãy kiểm tra lại túi tại cân.
          </p>
          {at === logisticsTargets.scale && (
            <>
              <p>
                Số đo mới trên cân: <span lang="zh-Hans">五百克</span> (wǔbǎi
                kè). Bạn ghi lại khối lượng nào?
              </p>
              {[250, 500, 750].map((weight) => (
                <button
                  key={weight}
                  type="button"
                  disabled={inactive}
                  onClick={() => void apply("check", String(weight))}
                >
                  Ghi {weight} g
                </button>
              ))}
            </>
          )}
        </>
      )}
      {stage === "corrected" && (
        <>
          <p>
            Bạn đã xác nhận túi đường trắng đủ 500 g. Phiếu vẫn chờ Tôn Mỹ duyệt
            trước khi gửi.
          </p>
          {at === logisticsTargets.npc && (
            <button
              type="button"
              disabled={inactive}
              onClick={() => void apply("approve")}
            >
              Báo Tôn Mỹ: túi đường đã đủ 500 g
            </button>
          )}
        </>
      )}
      {stage === "approved" && (
        <p>
          Tôn Mỹ đã duyệt phiếu giao số 17. Túi đường đã được sửa đúng khối
          lượng và có thể gửi đi.
        </p>
      )}
      {feedback && <p role="status">{feedback}</p>}
    </section>
  );
}

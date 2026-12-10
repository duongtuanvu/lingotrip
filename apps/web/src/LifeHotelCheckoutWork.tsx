import { useLayoutEffect, useRef, useState } from "react";
import { hotelCheckoutWork } from "../../../packages/language/hotel-checkout-work.ts";
import {
  advanceHotelCheckoutWork,
  readHotelCheckoutWork,
  type CheckoutWorkContext,
} from "./life-hotel-checkout-work.ts";

import { LocalListening } from "./LocalListening.tsx";

export function LifeHotelCheckoutWork({
  scope,
  storage,
  close,
}: {
  scope: CheckoutWorkContext;
  storage: Pick<Storage, "getItem" | "setItem">;
  close: () => void;
}) {
  const [progress, setProgress] = useState(() =>
    readHotelCheckoutWork(scope, storage),
  );
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const stage = progress.state === "ready" ? progress.stage : undefined;
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [stage]);

  async function choose(correct: boolean) {
    if (
      pending.current ||
      progress.state !== "ready" ||
      progress.stage === "completed"
    )
      return;
    const stage = progress.stage;
    if (!correct) {
      setFeedback(hotelCheckoutWork[stage].recovery);
      return;
    }
    pending.current = true;
    setBusy(true);
    try {
      const result = await advanceHotelCheckoutWork(
        scope,
        stage,
        stage === "clarify" ? "clarify-intent" : "return-card",
        storage,
        navigator.locks,
      );
      if (result.state === "ready") {
        setProgress(result);
        setFeedback("");
      } else if (result.state === "changed") {
        setProgress(readHotelCheckoutWork(scope, storage));
        setFeedback("Tiến độ đã thay đổi. Bạn đang xem bước mới nhất đã lưu.");
      } else if (result.state === "locked" || result.state === "invalid") {
        setProgress(result);
        setFeedback("");
      } else {
        setFeedback(
          "Chưa lưu được tiến độ. Bạn có thể chọn lại câu trả lời để thử tiếp.",
        );
      }
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const turn =
    stage && stage !== "completed" ? hotelCheckoutWork[stage] : undefined;
  return (
    <section
      className="word-card conversation"
      aria-label="Ca lễ tân: khách trả phòng"
    >
      <h3 ref={heading} tabIndex={-1}>
        Ca lễ tân: khách trả phòng
      </h3>
      <p>
        Vương Lệ giao bạn hỗ trợ một khách ở quầy. Đây là tình huống công việc;
        phòng của bạn không thay đổi.
      </p>
      {stage === "completed" && (
        <p role="status">
          Vương Lệ: Bạn đã xác nhận ý khách và nhận lại thẻ phòng. Bạn đã hoàn
          thành ca trả phòng.
        </p>
      )}
      {!stage && (
        <p role="status">
          {progress.state === "locked"
            ? "Ca trả phòng chỉ mở sau khi bạn đã nhận công buổi thực hành lễ tân."
            : "Không đọc được tiến độ ca trả phòng. Dữ liệu cũ vẫn được giữ nguyên."}
        </p>
      )}
      {turn && (
        <>
          <p aria-live="polite">Bước {stage === "clarify" ? "1" : "2"} / 2</p>
          <p>
            <strong>{turn.speaker}:</strong>{" "}
            <span lang="zh-Hans">{turn.zh}</span>
          </p>
          <p lang="zh-Latn">{turn.pinyin}</p>
          <LocalListening
            key={stage}
            text={turn.zh}
            locale="zh-Hans-CN"
            label="lời khách"
          />
          <details key={stage}>
            <summary>Xem nghĩa câu của khách</summary>
            <p>{turn.vi}</p>
          </details>
          <p>{turn.prompt}</p>
          <div className="conversation-choices">
            {(stage === "clarify" ? [false, true] : [true, false]).map(
              (correct) => {
                const choice = correct ? turn.correct : turn.alternative;
                return (
                  <button
                    key={choice.zh}
                    type="button"
                    disabled={busy}
                    onClick={() => void choose(correct)}
                  >
                    <span lang="zh-Hans">{choice.zh}</span>
                    <br />
                    <span lang="zh-Latn">{choice.pinyin}</span>
                    <br />
                    <span>{choice.vi}</span>
                  </button>
                );
              },
            )}
          </div>
        </>
      )}
      {feedback && <p role="status">{feedback}</p>}
      <button type="button" disabled={busy} onClick={close}>
        {stage === "completed" ? "Quay lại Vương Lệ" : "Để sau"}
      </button>
    </section>
  );
}

import { useRef, useState } from "react";
import {
  officeConflictReports,
  officeConflictRequest,
  officeConflictSlots,
  officeConflictTargets as targets,
  type OfficeConflictAction,
} from "../../../packages/core/life-office-conflict.ts";
import type { OfficeShiftScope } from "../../../packages/core/life-office-shift.ts";
import {
  readOfficeConflict,
  writeOfficeConflict,
} from "./life-office-conflict-storage.ts";

const slotOptions = ["keep-original", "change-room", "change-time"] as const;
const reportOptions = ["change-time", "keep-original", "change-room"] as const;

function Phrase({
  zh,
  pinyin,
  vi,
}: {
  zh: string;
  pinyin: string;
  vi?: string;
}) {
  return (
    <>
      <span lang="zh-Hans">{zh}</span>
      <br />
      <span lang="zh-Latn">{pinyin}</span>
      {vi && (
        <>
          <br />
          <span lang="vi">{vi}</span>
        </>
      )}
    </>
  );
}

export function LifeOfficeConflictPanel({
  at,
  scope,
  storage,
  close,
  onProgressChanged,
  canApply,
}: {
  at: OfficeConflictAction["at"];
  scope: OfficeShiftScope;
  storage: Pick<Storage, "getItem" | "setItem">;
  close: () => void;
  onProgressChanged: () => void;
  canApply?: () => boolean;
}) {
  const [view, setView] = useState(() => readOfficeConflict(scope, storage));
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  async function act(action: OfficeConflictAction) {
    if (view.state !== "ready" || pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const result = await writeOfficeConflict(
        scope,
        view.progress,
        action,
        storage,
        navigator.locks,
        canApply,
      );
      if (result.state === "saved" || result.state === "changed")
        onProgressChanged();
      setView(readOfficeConflict(scope, storage));
      setFeedback(
        "feedback" in result && typeof result.feedback === "string"
          ? result.feedback
          : result.state === "saved"
            ? ""
            : result.state === "changed"
              ? "Tiến độ đã thay đổi. Bạn hãy kiểm tra bước hiện tại."
              : "Chưa lưu được thao tác. Bạn có thể thử lại.",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function content() {
    if (view.state !== "ready")
      return (
        <p>
          {view.state === "locked"
            ? "Bạn cần báo lại cho Lý Mai về lần đặt phòng đầu tiên trước khi xử lý thay đổi."
            : "Chưa đọc được tiến độ đổi lịch họp. Bản lưu hiện tại không bị ghi đè."}
        </p>
      );
    const progress = view.progress;
    switch (progress.stage) {
      case "available":
        return at === targets.coworker ? (
          <>
            <p>
              <Phrase {...officeConflictRequest} />
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void act({ at, type: "receive" })}
            >
              Nhận thông báo trùng lịch phòng họp
            </button>
          </>
        ) : (
          <p>Bạn hãy gặp Lý Mai để nhận thông báo thay đổi lịch họp.</p>
        );
      case "requested":
        return at === targets.board ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void act({ at, type: "read-board" })}
          >
            Xem các phương án trên bảng lịch
          </button>
        ) : (
          <p>
            Bạn hãy xem Bảng lịch phòng họp để biết các khung giờ và phòng còn
            trống.
          </p>
        );
      case "board-read":
        return at === targets.board ? (
          <>
            <p>
              Phòng họp 302 đang bận lúc 16:00. Bạn hãy chọn một phương án còn
              trống.
            </p>
            <ul>
              {slotOptions.map((choice) => {
                const slot = officeConflictSlots[choice];
                return (
                  <li key={choice}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void act({ at, type: "select", choice })}
                    >
                      {choice === "keep-original"
                        ? "Giữ nguyên: "
                        : choice === "change-room"
                          ? "Đổi phòng: "
                          : "Đổi giờ: "}
                      Phòng họp {slot.room} lúc {slot.time}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p>
            Bạn hãy chọn phương án trên bảng lịch trước khi báo lại cho Lý Mai.
          </p>
        );
      case "selected": {
        const slot = officeConflictSlots[progress.branch];
        const selected = (
          <p>
            Bạn đã chọn phòng họp {slot.room} lúc {slot.time}.
          </p>
        );
        return at === targets.coworker ? (
          <>
            {selected}
            <p>
              Bạn hãy chọn câu tiếng Trung nêu đúng cả giờ họp và số phòng để
              báo với Lý Mai.
            </p>
            <ul>
              {reportOptions.map((choice) => {
                const { zh, pinyin } = officeConflictReports[choice];
                return (
                  <li key={choice}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void act({ at, type: "report", choice })}
                    >
                      <Phrase zh={zh} pinyin={pinyin} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <>
            {selected}
            <p>Bạn hãy quay lại gặp Lý Mai để xác nhận phương án đã chọn.</p>
          </>
        );
      }
      case "completed":
        return (
          <>
            <p>Lý Mai đã xác nhận lịch họp mới.</p>
            <p>
              <Phrase {...officeConflictReports[progress.branch]} />
            </p>
            <p>{officeConflictSlots[progress.branch].note}</p>
          </>
        );
    }
  }

  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label="Xử lý trùng lịch phòng họp"
    >
      <strong>Xử lý trùng lịch phòng họp</strong>
      <button type="button" disabled={busy} onClick={close}>
        Quay lại văn phòng
      </button>
      {content()}
      {feedback && <p role="status">{feedback}</p>}
    </section>
  );
}

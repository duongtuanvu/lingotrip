import { useRef, useState } from "react";
import {
  type OfficeShiftAction,
  type OfficeShiftScope,
  officeShiftTargets,
} from "../../../packages/core/life-office-shift.ts";
import {
  readOfficeShift,
  writeOfficeShift,
} from "./life-office-shift-storage.ts";
import { LifeOfficeShiftPanel } from "./LifeOfficeShiftPanel.tsx";

export function LifeOfficeShift({
  at,
  scope,
  storage,
  close,
  onProgressChanged,
  canApply,
  onConflict,
}: {
  at: typeof officeShiftTargets.board | typeof officeShiftTargets.coworker;
  scope: OfficeShiftScope;
  storage: Pick<Storage, "getItem" | "setItem">;
  close: () => void;
  onProgressChanged: () => void;
  canApply?: () => boolean;
  onConflict: () => void;
}) {
  const [view, setView] = useState(() => readOfficeShift(scope, storage));
  const [feedback, setFeedback] = useState("");
  const pending = useRef(false);
  async function act(action: OfficeShiftAction) {
    if (view.state !== "ready" || pending.current) return;
    pending.current = true;
    try {
      const result = await writeOfficeShift(
        scope,
        view.stage,
        action,
        storage,
        navigator.locks,
        canApply,
      );
      if (result.state === "saved" || result.state === "changed")
        onProgressChanged();
      setView(readOfficeShift(scope, storage));
      setFeedback(
        "feedback" in result && typeof result.feedback === "string"
          ? result.feedback
          : result.state === "saved"
            ? ""
            : result.state === "changed"
              ? "Tiến độ đã thay đổi. Hãy kiểm tra bước hiện tại."
              : "Chưa lưu được thao tác. Hãy thử lại.",
      );
    } finally {
      pending.current = false;
    }
  }
  return (
    <div className="life-walk-clock life-hotel-note">
      {view.state === "ready" ? (
        <LifeOfficeShiftPanel
          at={at}
          stage={view.stage}
          feedback={feedback}
          onAction={(action) => void act(action)}
          onClose={close}
          onConflict={onConflict}
        />
      ) : (
        <section aria-label="Nhiệm vụ văn phòng">
          <p>Chưa đọc được tiến độ. Bản lưu hiện tại không bị ghi đè.</p>
          <button type="button" onClick={close}>
            Đóng
          </button>
        </section>
      )}
    </div>
  );
}

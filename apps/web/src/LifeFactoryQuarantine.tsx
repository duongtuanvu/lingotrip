import { useEffect, useRef, useState, type ComponentProps } from "react";
import type {
  FactoryQuarantineAction,
  FactoryQuarantineRecord,
} from "../../../packages/core/life-factory-quarantine.ts";
import { LifeFactoryQuarantinePanel } from "./LifeFactoryQuarantinePanel.tsx";
import {
  readFactoryQuarantine,
  writeFactoryQuarantine,
} from "./life-factory-quarantine-storage.ts";
import type { FactoryScope } from "./life-factory-quality-storage.ts";

type Props = Readonly<{
  at: FactoryQuarantineAction["at"];
  scope: FactoryScope;
  storage: Pick<Storage, "getItem" | "setItem">;
  close: () => void;
  onProgressChanged: (record?: FactoryQuarantineRecord) => void;
}>;
type Feedback = ComponentProps<typeof LifeFactoryQuarantinePanel>["feedback"];

const unavailableText = {
  closed: "Bài thực hành này chỉ mở trong ca làm việc tại phòng kiểm tra nhãn.",
  prerequisite:
    "Hãy hoàn thành bài kiểm tra nhãn với quản ca Lâm trong ca này trước.",
  unavailable: "Chưa đọc được tiến độ. Bản lưu hiện tại không bị ghi đè.",
};

export function LifeFactoryQuarantine({
  at,
  scope,
  storage,
  close,
  onProgressChanged,
}: Props) {
  const [view, setView] = useState(() => readFactoryQuarantine(scope, storage));
  const [feedback, setFeedback] = useState<Feedback>();
  const [pending, setPending] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    function refresh() {
      if (busy.current) return;
      setView(readFactoryQuarantine(scope, storage));
      setFeedback(undefined);
    }
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [scope, storage]);

  async function act(action: FactoryQuarantineAction) {
    if (view.state !== "ready" || action.at !== at || busy.current) return;
    busy.current = true;
    setPending(true);
    setFeedback(undefined);
    try {
      const result = await writeFactoryQuarantine(
        scope,
        view.day,
        action,
        storage,
        globalThis.navigator?.locks,
      );
      const updated = readFactoryQuarantine(scope, storage);
      setView(updated);
      if (result.state === "progress") {
        // Refresh scene from the canonical readback, not an optimistic stage.
        if (updated.state === "ready") {
          onProgressChanged(updated.record ?? undefined);
        } else {
          onProgressChanged();
        }
      } else {
        setFeedback(result.state);
      }
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <div className="life-walk-clock life-hotel-note" aria-busy={pending}>
      {view.state === "ready" ? (
        <LifeFactoryQuarantinePanel
          day={view.day}
          at={at}
          record={view.record}
          feedback={feedback}
          pending={pending}
          onAction={(action) => void act(action)}
          onClose={() => {
            if (!busy.current) close();
          }}
        />
      ) : (
        <section aria-label="Xử lý thùng giấy có nhãn sai">
          <p role="status">{unavailableText[view.state]}</p>
          <button type="button" disabled={pending} onClick={close}>
            Đóng bài thực hành
          </button>
        </section>
      )}
    </div>
  );
}

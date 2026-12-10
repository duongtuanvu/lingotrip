import { useRef, useState } from "react";
import type { FactoryQualityAction } from "../../../packages/core/life-factory-quality.ts";
import {
  LifeFactoryQualityPanel,
  type LifeFactoryQualityPanelProps,
} from "./LifeFactoryQualityPanel.tsx";
import {
  readFactoryQuality,
  writeFactoryQuality,
  type FactoryScope,
} from "./life-factory-quality-storage.ts";

export function LifeFactoryQuality({
  at,
  scope,
  storage,
  close,
  onProgressChanged,
  onQuarantine,
}: {
  at: FactoryQualityAction["at"];
  scope: FactoryScope;
  storage: Pick<Storage, "getItem" | "setItem">;
  close: () => void;
  onProgressChanged: () => void;
  onQuarantine: () => void;
}) {
  const [view, setView] = useState(() => readFactoryQuality(scope, storage));
  const [feedback, setFeedback] =
    useState<LifeFactoryQualityPanelProps["feedback"]>();
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  async function act(action: FactoryQualityAction) {
    if (view.state !== "ready" || view.day === undefined || busy.current)
      return;
    busy.current = true;
    setPending(true);
    try {
      const result = await writeFactoryQuality(
        scope,
        view.day,
        action,
        storage,
        navigator.locks,
      );
      if (result.state === "progress" || result.state === "completed")
        onProgressChanged();
      setView(readFactoryQuality(scope, storage));
      setFeedback(result.state);
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return (
    <div className="life-walk-clock life-hotel-note">
      {view.state === "ready" ? (
        <LifeFactoryQualityPanel
          context={scope}
          clock={view.clock}
          at={at}
          attempt={view.attempt}
          completion={view.completion}
          pending={pending}
          feedback={feedback}
          onAction={(action) => void act(action)}
          onClose={close}
          onQuarantine={onQuarantine}
        />
      ) : (
        <section aria-label="Ca kiểm tra nhãn">
          <p>Chưa đọc được tiến độ. Bản lưu hiện tại không bị ghi đè.</p>
          <button type="button" onClick={close}>
            Đóng
          </button>
        </section>
      )}
    </div>
  );
}

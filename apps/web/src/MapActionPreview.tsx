import { useState } from "react";
import type { MapAction } from "./map-actions.ts";
import "./map-action-preview.css";

export function MapActionPreview({
  action,
  onStepChange,
  onViewInScene,
}: {
  action: MapAction;
  onStepChange?: (step: number) => void;
  onViewInScene?: () => void;
}) {
  const [completed, setCompleted] = useState(0);
  const next = action.steps[completed];
  const result = action.steps[completed - 1]?.result;
  return (
    <details className="map-action-preview" data-map-action={action.entity}>
      <summary>{action.label}</summary>
      <div className="map-action-body" role="region" aria-label={action.label}>
        <p>
          <strong>{action.object}</strong> ·{" "}
          {onStepChange ? "Thực hành trên vật thể" : "Thao tác mô phỏng"}
        </p>
        <ol className="map-action-steps" aria-label="Các bước thao tác">
          {action.steps.map(({ label }, index) => (
            <li
              key={label}
              data-step-state={
                index < completed
                  ? "done"
                  : index === completed
                    ? "current"
                    : "next"
              }
              aria-current={index === completed ? "step" : undefined}
            >
              {label}
            </li>
          ))}
        </ol>
        <p role="status">
          {result ?? "Chọn bước đầu tiên để thử thao tác với đồ vật này."}
        </p>
        {next ? (
          <button
            type="button"
            className="primary"
            key={next.label}
            onClick={() => {
              const step = Math.min(completed + 1, action.steps.length);
              setCompleted(step);
              onStepChange?.(step);
            }}
          >
            {next.label}
          </button>
        ) : (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setCompleted(0);
              onStepChange?.(0);
            }}
          >
            Làm lại
          </button>
        )}
        {completed > 0 && onViewInScene && (
          <button type="button" className="secondary" onClick={onViewInScene}>
            Xem cân trong chợ
          </button>
        )}
      </div>
    </details>
  );
}

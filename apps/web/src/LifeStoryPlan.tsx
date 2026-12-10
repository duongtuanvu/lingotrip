import { useEffect, useId, useRef, useState } from "react";
import type { LifeCharacter } from "../../../packages/core/life-character.ts";
import {
  planLifeStory,
  type LifeStoryEvidence,
} from "../../../packages/core/life-story-plan.ts";
import {
  isLifeStoryEvidenceKey,
  readLifeStoryEvidence,
} from "./life-story-evidence.ts";

const emptyEvidence: LifeStoryEvidence = {
  logisticsPaid: false,
  marketMet: false,
  officeReported: false,
  officeHelped: false,
  officeConflict: false,
  mealCooked: false,
};

export function LifeStoryPlan({
  character,
  storage,
  disabled,
  refreshToken,
  onOpenChange,
}: {
  character: LifeCharacter;
  storage: Pick<Storage, "getItem">;
  disabled: boolean;
  refreshToken: number;
  onOpenChange: (open: boolean) => void;
}) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [isOpen, setOpen] = useState(false);
  const [evidence, setEvidence] = useState<LifeStoryEvidence>(emptyEvidence);
  const plan = planLifeStory(character, evidence);
  useEffect(() => {
    if (!isOpen) return;
    const refresh = () =>
      setEvidence(readLifeStoryEvidence(character, storage));
    const onStorage = (event: StorageEvent) => {
      if (isLifeStoryEvidenceKey(event.key)) refresh();
    };
    refresh();
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [character, isOpen, refreshToken, storage]);
  if (!plan) return null;

  return (
    <>
      <button
        ref={trigger}
        className="life-story-trigger"
        type="button"
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={() => {
          const element = dialog.current;
          if (!element || element.open) return;
          setEvidence(readLifeStoryEvidence(character, storage));
          element.showModal();
          setOpen(true);
          onOpenChange(true);
        }}
      >
        Kế hoạch cuộc sống
      </button>
      <dialog
        ref={dialog}
        className="life-story-dialog"
        aria-labelledby={titleId}
        onClose={() => {
          setOpen(false);
          onOpenChange(false);
          trigger.current?.focus({ preventScroll: true });
        }}
      >
        <section aria-labelledby={titleId}>
          <header className="life-story-header">
            <h2 id={titleId}>{plan.heading}</h2>
            <button type="button" onClick={() => dialog.current?.close()}>
              Đóng kế hoạch
            </button>
          </header>
          <p className="life-story-goal">Mục tiêu: {plan.goalLabel}.</p>
          <p>{plan.intro}</p>
          <ol className="life-story-steps">
            {plan.steps.map((step) => (
              <li
                key={step.id}
                data-life-story-step={step.id}
                data-complete={step.complete}
              >
                <div className="life-story-step-title">
                  <strong>{step.title}</strong>
                  <span>
                    {step.complete ? "Đã hoàn thành" : "Chưa hoàn thành"}
                  </span>
                </div>
                <p>{step.detail}</p>
              </li>
            ))}
          </ol>
          <p className="life-story-note">
            Bạn có thể thực hiện các gợi ý này khi thuận tiện hoặc tiếp tục khám
            phá thành phố.
          </p>
        </section>
      </dialog>
    </>
  );
}

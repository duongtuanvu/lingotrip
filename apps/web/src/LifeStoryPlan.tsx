import { useEffect, useId, useRef, useState } from "react";
import { LifeStoryCareerSwitch } from "./LifeStoryCareerSwitch.tsx";
import { officeConflictReports } from "../../../packages/core/life-office-conflict.ts";
import {
  officeStoryReviewTargets,
  type OfficeStoryBranch,
} from "../../../packages/core/life-office-story-review.ts";
import {
  inspectOfficeStoryReview,
  officeStoryReviewKey,
} from "./life-office-story-review-storage.ts";

import {
  lifeGoals,
  type LifeCharacter,
} from "../../../packages/core/life-character.ts";
import {
  loadLifeCharacter,
  saveLifeGoalAcrossTabs,
  type LifeRecord,
} from "./life-character-save.ts";
import {
  planLifeStory,
  type LifeStoryEvidence,
} from "../../../packages/core/life-story-plan.ts";
import {
  isLifeStoryEvidenceKey,
  readLifeStoryEvidence,
} from "./life-story-evidence.ts";

type Goal = LifeCharacter["goal"];
const sameJourney = (active: LifeCharacter, saved: LifeCharacter) =>
  active.destination === saved.destination &&
  active.role === saved.role &&
  active.name === saved.name &&
  active.beginning === saved.beginning &&
  active.look === saved.look;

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
  careerSwitch,
}: {
  character: LifeCharacter;
  storage: Pick<Storage, "getItem" | "setItem">;
  disabled: boolean;
  refreshToken: number;
  onOpenChange: (open: boolean) => void;
  careerSwitch?: {
    world: string;
    canApply: () => boolean;
    onSwitched: (record: LifeRecord) => void;
  };
}) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [isOpen, setOpen] = useState(false);
  const [evidence, setEvidence] = useState<LifeStoryEvidence>(emptyEvidence);
  const [currentGoal, setCurrentGoal] = useState<Goal>();
  const [officePhrase, setOfficePhrase] = useState<OfficeStoryBranch>();
  const [edit, setEdit] = useState<{ record: LifeRecord; goal: Goal }>();
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const editEpoch = useRef(0);
  const storyCharacter = currentGoal
    ? { ...character, goal: currentGoal }
    : character;
  const plan = planLifeStory(storyCharacter, evidence);
  function savedInThisJourney() {
    const saved = loadLifeCharacter(character.destination, storage);
    return saved.state === "saved" &&
      sameJourney(character, saved.value.character)
      ? saved.value
      : undefined;
  }

  async function updateGoal() {
    if (!edit || pending.current || edit.goal === edit.record.character.goal)
      return;
    const element = dialog.current;
    if (!element?.open) return;
    const epoch = editEpoch.current;
    pending.current = true;
    setSaving(true);
    setStatus("");
    try {
      const result = await saveLifeGoalAcrossTabs(
        character.destination,
        edit.goal,
        edit.record.revision,
        storage,
        navigator.locks,
        () =>
          element.isConnected && element.open && editEpoch.current === epoch,
      );
      if (!element.isConnected || !element.open || editEpoch.current !== epoch)
        return;
      if (result.state === "saved") {
        setCurrentGoal(result.value.character.goal);
        setEdit(undefined);
        setStatus("Đã đổi mục tiêu.");
      } else if (result.state === "changed") {
        setCurrentGoal(savedInThisJourney()?.character.goal);
        setEdit(undefined);
        setStatus(
          "Hồ sơ đã thay đổi ở tab khác. Hãy mở lại phần đổi mục tiêu để thử lại.",
        );
      } else {
        setStatus("Chưa lưu được mục tiêu. Tiến độ của bạn vẫn giữ nguyên.");
      }
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }
  useEffect(() => {
    if (!isOpen) return;
    const refresh = () => {
      setEvidence(readLifeStoryEvidence(character, storage));
      const review = inspectOfficeStoryReview(
        {
          mode: "life",
          destination: character.destination,
          role: character.role,
          world: officeStoryReviewTargets.world,
          storyPreview: true,
        },
        storage,
      );
      setOfficePhrase(
        review.state === "ready" && review.record?.stage === "completed"
          ? review.branch
          : undefined,
      );
    };
    const onStorage = (event: StorageEvent) => {
      if (
        isLifeStoryEvidenceKey(event.key) ||
        event.key === officeStoryReviewKey
      )
        refresh();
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
          setCurrentGoal(savedInThisJourney()?.character.goal);
          setStatus("");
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
          editEpoch.current++;
          setEdit(undefined);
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
          {edit ? (
            <div className="life-story-edit">
              <label>
                Mục tiêu mới
                <select
                  disabled={saving}
                  value={edit.goal}
                  onChange={(event) => {
                    const goal = event.currentTarget.value;
                    if (Object.hasOwn(lifeGoals, goal)) {
                      setEdit({ ...edit, goal: goal as Goal });
                      setStatus("");
                    }
                  }}
                >
                  {(Object.keys(lifeGoals) as Goal[]).map((goal) => (
                    <option key={goal} value={goal}>
                      {lifeGoals[goal]}
                    </option>
                  ))}
                </select>
              </label>
              <p>
                Đổi mục tiêu chỉ sắp xếp lại các gợi ý. Nghề và tiến độ của bạn
                không thay đổi.
              </p>
              <div className="life-story-edit-actions">
                <button
                  type="button"
                  disabled={saving || edit.goal === edit.record.character.goal}
                  onClick={() => void updateGoal()}
                >
                  Lưu mục tiêu
                </button>
                <button
                  type="button"
                  onClick={() => {
                    editEpoch.current++;
                    setEdit(undefined);
                    setStatus("");
                  }}
                >
                  Hủy đổi mục tiêu
                </button>
              </div>
            </div>
          ) : (
            <button
              className="life-story-edit-button"
              type="button"
              disabled={saving}
              onClick={() => {
                const record = savedInThisJourney();
                if (!record) {
                  setStatus(
                    "Hồ sơ đã thay đổi ở tab khác. Hãy tải lại để xem nhân vật hiện tại.",
                  );
                  return;
                }
                editEpoch.current++;
                setCurrentGoal(record.character.goal);
                setEdit({ record, goal: record.character.goal });
                setStatus("");
              }}
            >
              Đổi mục tiêu
            </button>
          )}
          {status && <p role="status">{status}</p>}
          {careerSwitch && (
            <LifeStoryCareerSwitch
              character={character}
              world={careerSwitch.world}
              storage={storage}
              enabled={isOpen && !edit && !saving}
              canApply={() =>
                Boolean(dialog.current?.open && careerSwitch.canApply())
              }
              onSwitched={(record) => {
                dialog.current?.close();
                onOpenChange(false);
                careerSwitch.onSwitched(record);
              }}
            />
          )}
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
          {officePhrase && (
            <details className="life-story-phrase">
              <summary>Câu báo lịch đã ôn</summary>
              <p lang="zh-Hans">{officeConflictReports[officePhrase].zh}</p>
              <p>{officeConflictReports[officePhrase].pinyin}</p>
              <p>{officeConflictReports[officePhrase].vi}</p>
            </details>
          )}
          <p className="life-story-note">
            Bạn có thể thực hiện các gợi ý này khi thuận tiện hoặc tiếp tục khám
            phá thành phố.
          </p>
        </section>
      </dialog>
    </>
  );
}

import { officeConflictReports } from "../../../packages/core/life-office-conflict.ts";
import type { LifeCharacter } from "../../../packages/core/life-character.ts";
import {
  officeStoryReviewTargets,
  officeStoryRoutes,
  type OfficeStoryAction,
  type OfficeStoryBranch,
  type OfficeStoryRecord,
} from "../../../packages/core/life-office-story-review.ts";
import "./life-office-story-review.css";

const reviewChoices = ["change-room", "change-time", "keep-original"] as const;
const routeLabels = {
  solo: "Tự ôn tại bàn làm việc",
  partner: "Luyện với Lý Mai",
} as const;
type At = (typeof officeStoryReviewTargets)["coworker" | "workstation"];

export function LifeOfficeStoryReview({
  branch,
  record,
  goal,
  at,
  busy,
  message,
  onAction,
  onClose,
}: {
  branch: OfficeStoryBranch;
  record: OfficeStoryRecord | null;
  goal: LifeCharacter["goal"];
  at: At;
  busy: boolean;
  message: string;
  onAction: (action: OfficeStoryAction) => void;
  onClose: () => void;
}) {
  const { coworker, workstation } = officeStoryReviewTargets;
  const atCoworker = at === coworker;
  const progress = record?.branch === branch ? record : null;
  const answerAt = progress?.route === "solo" ? workstation : coworker;
  const finished = progress?.stage === "completed";
  const report = officeConflictReports[branch];
  return (
    <section
      className="life-walk-clock life-hotel-note life-office-story-review"
      aria-label="Ôn cách báo lịch"
      aria-busy={busy}
    >
      <header>
        <h2>Ôn cách báo lịch</h2>
        <button type="button" onClick={onClose}>
          Đóng phần ôn
        </button>
      </header>
      {message && <p role="status">{message}</p>}
      {finished ? (
        <>
          <p>Bạn đã chọn đúng câu báo lịch họp đã chốt.</p>
          <p className="life-office-story-review-phrase">
            <span lang="zh-Hans">{report.zh}</span>
            <span lang="zh-Latn">{report.pinyin}</span>
            <span>{report.vi}</span>
          </p>
          <p>Lần sau khi quay lại văn phòng, bạn có thể xem lại câu đã ôn.</p>
        </>
      ) : !progress ? (
        atCoworker ? (
          <>
            <p>
              Bạn đã báo lịch họp mới. Bạn muốn tự ôn ở bàn làm việc hay luyện
              cùng Lý Mai?
            </p>
            <ul className="life-office-story-review-options">
              {officeStoryRoutes(goal).map((route) => (
                <li key={route}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      onAction({ type: "choose", at: coworker, route })
                    }
                  >
                    {routeLabels[route]}
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>Bạn hãy gặp Lý Mai để chọn cách ôn câu báo lịch họp.</p>
        )
      ) : at !== answerAt ? (
        <p>
          {progress.route === "solo"
            ? "Bạn đã chọn tự ôn. Hãy đến bàn làm việc để chọn câu tiếng Trung."
            : "Bạn đã chọn luyện cùng Lý Mai. Hãy quay lại gặp cô ấy để báo lại lịch họp."}
        </p>
      ) : (
        <>
          <p>
            {progress.route === "solo"
              ? "Bạn hãy nhớ lại lịch họp đã chốt và chọn câu tiếng Trung nêu đúng giờ họp và số phòng."
              : "Lý Mai hỏi: Bạn sẽ báo giờ họp và số phòng đã chốt bằng câu tiếng Trung nào?"}
          </p>
          <ul className="life-office-story-review-options">
            {reviewChoices.map((answer) => {
              const { zh, pinyin } = officeConflictReports[answer];
              return (
                <li key={answer}>
                  <button
                    className="life-office-story-review-phrase"
                    type="button"
                    disabled={busy}
                    onClick={() => onAction({ type: "answer", at, answer })}
                  >
                    <span lang="zh-Hans">{zh}</span>
                    <span lang="zh-Latn">{pinyin}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

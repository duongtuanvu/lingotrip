import { useRef, useState } from "react";
import {
  studentClassroomBrief,
  studentClassroomChoices,
  studentClassroomNotice,
  studentClassroomReports,
  studentClassroomTargets as targets,
  type StudentClassroomAction,
  type StudentClassroomScope,
} from "../../../packages/core/life-student-classroom.ts";
import {
  readStudentClassroom,
  writeStudentClassroom,
} from "./life-student-classroom-storage.ts";

function LearningPhrase({
  phrase,
}: {
  phrase: { zh: string; pinyin: string; vi: string };
}) {
  return (
    <>
      <p lang="zh-Hans">{phrase.zh}</p>
      <p lang="zh-Latn">{phrase.pinyin}</p>
      <p>{phrase.vi}</p>
    </>
  );
}

export function LifeStudentClassroomPanel({
  at,
  scope,
  storage,
  close,
  onProgressChanged,
}: {
  at: StudentClassroomAction["at"];
  scope: StudentClassroomScope;
  storage: Pick<Storage, "getItem" | "setItem">;
  close: () => void;
  onProgressChanged: () => void;
}) {
  const [view, setView] = useState(() => readStudentClassroom(scope, storage));
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  async function act(action: StudentClassroomAction) {
    if (view.state !== "ready" || pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const result = await writeStudentClassroom(
        scope,
        view.stage,
        action,
        storage,
        navigator.locks,
      );
      if (result.state === "saved" || result.state === "changed")
        onProgressChanged();
      setView(readStudentClassroom(scope, storage));
      setFeedback(
        "feedback" in result && typeof result.feedback === "string"
          ? result.feedback
          : result.state === "saved"
            ? ""
            : result.state === "changed"
              ? "Tiến độ đã thay đổi. Em hãy kiểm tra lại bước hiện tại."
              : "Chưa lưu được thao tác. Em có thể thử lại.",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const defer = at === targets.guide && (
    <button
      type="button"
      disabled={busy}
      onClick={() => void act({ type: "defer", at })}
    >
      {view.state === "ready" && view.stage === "available"
        ? "Để em quay lại sau"
        : "Để em xem lại thông báo"}
    </button>
  );

  function content() {
    if (view.state !== "ready")
      return (
        <p>
          {view.state === "locked"
            ? "Em phải hoàn thành buổi điểm danh trước khi nhận thông báo đổi phòng."
            : "Chưa đọc được tiến độ đổi phòng. Bản lưu hiện tại không bị ghi đè."}
        </p>
      );
    switch (view.stage) {
      case "available":
        return at === targets.guide ? (
          <>
            <LearningPhrase phrase={studentClassroomBrief} />
            <button
              type="button"
              disabled={busy}
              onClick={() => void act({ type: "receive", at })}
            >
              Nhận thông báo đổi phòng học
            </button>
            {defer}
          </>
        ) : (
          <p>Em hãy gặp chị Lan để biết em thuộc nhóm nào.</p>
        );
      case "requested":
        return at === targets.notice ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void act({ type: "read-notice", at })}
          >
            Đọc thông báo đổi phòng
          </button>
        ) : (
          <p>
            Em hãy đến Biển tập trung và điểm danh để đọc thông báo đổi phòng.
          </p>
        );
      case "notice-read":
        return at === targets.notice ? (
          <>
            <LearningPhrase phrase={studentClassroomNotice} />
            <p>
              Em thuộc nhóm 2. Theo thông báo, nhóm của em sẽ học ở phòng nào?
            </p>
            {studentClassroomChoices.map(({ id, vi }) => (
              <button
                type="button"
                key={id}
                disabled={busy}
                onClick={() => void act({ type: "choose", at, choice: id })}
              >
                {vi}
              </button>
            ))}
          </>
        ) : (
          <p>
            Em hãy xác nhận nhóm và phòng học mới trên thông báo trước khi báo
            lại cho chị Lan.
          </p>
        );
      case "location-selected":
        return at === targets.guide ? (
          <>
            <p>
              Em hãy chọn câu tiếng Trung để nói với chị Lan em thuộc nhóm nào
              và sẽ học ở phòng nào.
            </p>
            {studentClassroomReports.map(({ id, zh, pinyin }) => (
              <button
                type="button"
                key={id}
                disabled={busy}
                onClick={() => void act({ type: "report", at, choice: id })}
              >
                <span lang="zh-Hans">{zh}</span>
                <br />
                <span lang="zh-Latn">{pinyin}</span>
              </button>
            ))}
            {defer}
          </>
        ) : (
          <>
            <LearningPhrase phrase={studentClassroomNotice} />
            <p>
              Em đã chọn nhóm 2 và phòng học 305. Hãy quay lại gặp chị Lan để
              báo kết quả.
            </p>
          </>
        );
      case "completed":
        return (
          <p>Chị Lan đã xác nhận: Em thuộc nhóm 2 và sẽ học ở phòng 305.</p>
        );
    }
  }

  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label="Đổi phòng học"
    >
      <strong>Đổi phòng học</strong>
      <button type="button" disabled={busy} onClick={close}>
        Quay lại sân ga
      </button>
      {content()}
      {feedback && <p role="status">{feedback}</p>}
    </section>
  );
}

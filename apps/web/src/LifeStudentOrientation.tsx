import { useRef, useState } from "react";
import { createLifeClock } from "../../../packages/core/life-clock.ts";
import {
  studentOrientationTargets as targets,
  type StudentOrientationAction,
  type StudentOrientationContext,
} from "../../../packages/core/life-student-orientation.ts";
import { loadLifeClock } from "./life-clock-storage.ts";
import {
  readStudentOrientation,
  writeStudentOrientation,
} from "./life-student-orientation-storage.ts";

export function LifeStudentOrientation({
  at,
  context,
  storage,
  close,
  onProgressChanged,
  onClassroom,
}: {
  at: StudentOrientationAction["entity"];
  context: StudentOrientationContext;
  storage: Pick<Storage, "getItem" | "setItem">;
  close: () => void;
  onProgressChanged: () => void;
  onClassroom: () => void;
}) {
  const [view, setView] = useState(() =>
    readStudentOrientation(context, storage),
  );
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  async function act(action: StudentOrientationAction) {
    if (view.state !== "ready" || pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const source = loadLifeClock(context, storage);
      const clock =
        source.state === "saved"
          ? source.clock
          : source.state === "empty"
            ? createLifeClock(8 * 60)
            : undefined;
      const result = clock
        ? await writeStudentOrientation(
            context,
            clock,
            view.stage,
            action,
            storage,
            navigator.locks,
          )
        : { state: "unavailable" };
      if (result.state === "ready") onProgressChanged();
      setView(readStudentOrientation(context, storage));
      setFeedback(
        result.state === "incorrect"
          ? "Giờ tập trung là 10:00. 十点 (shí diǎn) là 10 giờ; 十一点 (shíyī diǎn) là 11 giờ."
          : result.state === "inactive"
            ? "Buổi hướng dẫn mở từ 09:00 đến 12:00, thứ Hai đến thứ Sáu theo giờ trong game. Bạn có thể dùng đồng hồ Life để đến giờ học."
            : result.state === "ready"
              ? ""
              : "Chưa ghi được bước này. Bạn có thể mở lại để kiểm tra tiến độ.",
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
          Chưa đọc được tiến độ điểm danh. Bản lưu hiện tại không bị ghi đè.
        </p>
      );
    switch (view.stage) {
      case "start":
        return at === targets.guide ? (
          <>
            <p>
              Chị Lan: Chào em! Hôm nay tân sinh viên tập trung tại sân ga. Em
              hãy xem biển để biết giờ điểm danh rồi lấy tài liệu nhé.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void act({ type: "receive", entity: at })}
            >
              Nhận hướng dẫn điểm danh
            </button>
          </>
        ) : (
          <p>Em hãy gặp chị Lan để nhận hướng dẫn trước.</p>
        );
      case "received":
        return at === targets.notice ? (
          <>
            <p lang="zh-Hans">请在上午十点到集合点签到。</p>
            <p lang="zh-Latn">
              Qǐng zài shàngwǔ shí diǎn dào jíhédiǎn qiāndào.
            </p>
            <p>
              Mời em đến điểm tập trung để điểm danh. Hãy đọc mốc giờ trên biển.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void act({ type: "read-notice", entity: at })}
            >
              Đọc biển điểm danh
            </button>
          </>
        ) : (
          <p>Em hãy đọc Biển tập trung và điểm danh ở sân ga.</p>
        );
      case "notice-read":
        return at === targets.materials ? (
          <>
            <p lang="zh-Hans">请领取一份新生资料。</p>
            <p lang="zh-Latn">Qǐng lǐngqǔ yí fèn xīnshēng zīliào.</p>
            <p>Mời em nhận một bộ tài liệu dành cho tân sinh viên.</p>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void act({ type: "collect-materials", entity: at })
              }
            >
              Nhận một bộ tài liệu
            </button>
          </>
        ) : (
          <p>Em hãy tới Kệ tài liệu học để nhận một bộ tài liệu.</p>
        );
      case "materials-collected":
        return at === targets.guide ? (
          <>
            <p>
              Chị Lan: Trên biển ghi tân sinh viên tập trung lúc mấy giờ sáng?
            </p>
            {(["10:00", "11:00"] as const).map((time) => (
              <button
                key={time}
                type="button"
                disabled={busy}
                onClick={() => void act({ type: "check-in", entity: at, time })}
              >
                {time}
              </button>
            ))}
          </>
        ) : (
          <p>
            Em đã nhận một bộ tài liệu. Hãy quay lại gặp chị Lan để điểm danh.
          </p>
        );
      case "completed":
        return (
          <>
            <p>Bạn đã điểm danh và nhận một bộ tài liệu tân sinh viên.</p>
            {at === targets.guide && (
              <button type="button" onClick={onClassroom}>
                Xem thông báo đổi phòng học
              </button>
            )}
          </>
        );
    }
  }

  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label="Điểm hẹn tân sinh viên"
    >
      <strong>Điểm hẹn tân sinh viên</strong>
      <button type="button" onClick={close} disabled={busy}>
        Đóng hướng dẫn
      </button>
      {content()}
      {feedback && <p role="status">{feedback}</p>}
    </section>
  );
}

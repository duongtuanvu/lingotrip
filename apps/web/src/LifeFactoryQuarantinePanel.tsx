import { useId } from "react";
import { factoryQualitySample } from "../../../packages/core/life-factory-quality.ts";
import {
  factoryQuarantineLanguage as language,
  factoryQuarantineTargets as targets,
  type FactoryQuarantineAction as Action,
  type FactoryQuarantineRecord as Record,
} from "../../../packages/core/life-factory-quarantine.ts";
import type { writeFactoryQuarantine } from "./life-factory-quarantine-storage.ts";

type Status = Exclude<
  Awaited<ReturnType<typeof writeFactoryQuarantine>>["state"],
  "progress"
>;
const feedback: RecordMap = {
  "already-reported":
    "Bạn đã báo cáo việc đặt thùng giấy vào khu vực chờ xử lý trong ca này.",
  closed:
    "Ca thực hành đã kết thúc. Bạn có thể thử lại trong ca làm việc tiếp theo.",
  prerequisite:
    "Bạn cần hoàn thành bài kiểm tra nhãn thùng giấy trong ca này trước.",
  unavailable:
    "Chưa thể đọc hoặc lưu tiến độ. Bạn hãy thử mở lại bài thực hành.",
  stale:
    "Bước này không còn phù hợp. Hãy mở lại bài thực hành để xem bước tiếp theo.",
  "wrong-box":
    "Thùng giấy này có nhãn đúng. Hãy đọc lại các nhãn và chọn thùng ghi sai màu.",
  "park-first": "Hãy đặt thùng giấy vào khu vực chờ xử lý trước khi báo cáo.",
  "hold-do-not-release":
    "Không gửi thùng giấy có nhãn sai đi. Hãy giữ thùng ở khu vực chờ xử lý và hỏi quản ca.",
  "hold-do-not-relabel":
    "Đừng tự thay nhãn. Hãy giữ thùng ở khu vực chờ xử lý và hỏi quản ca.",
};
type RecordMap = { [Key in Status]: string };

type Props = Readonly<{
  day: number;
  at: Action["at"];
  record: Record | null;
  feedback?: Status;
  pending?: boolean;
  onAction: (action: Action) => void;
  onClose: () => void;
}>;

function Phrase({
  zh,
  pinyin,
  vi,
}: {
  zh: string;
  pinyin: string;
  vi: string;
}) {
  return (
    <span style={{ display: "block", overflowWrap: "anywhere" }}>
      <span lang="zh-Hans">{zh}</span>
      <br />
      <span>{pinyin}</span>
      <br />
      <span>{vi}</span>
    </span>
  );
}

export function LifeFactoryQuarantinePanel({
  day,
  at,
  record,
  feedback: status,
  pending,
  onAction,
  onClose,
}: Props) {
  const heading = useId();
  const stage = record?.day === day ? record.stage : undefined;
  const supervisor = at === targets.supervisor;
  const bench = at === targets.bench;
  const zone = at === targets.zone;
  return (
    <section aria-labelledby={heading}>
      <h2 id={heading}>Xử lý thùng giấy có nhãn sai</h2>
      <p role="status">{status ? feedback[status] : ""}</p>
      {!stage && supervisor && (
        <>
          <Phrase {...language.instructions} />
          <button
            type="button"
            disabled={pending}
            onClick={() => onAction({ type: "receive", at })}
          >
            Nhận hướng dẫn của quản ca
          </button>
        </>
      )}
      {stage === "received" &&
        (bench ? (
          <>
            <p>
              Mỗi thùng giấy trong bài thực hành phải có nhãn ghi «màu đỏ». Hãy
              đọc nhãn rồi chọn một thùng giấy có nhãn ghi sai màu.
            </p>
            {factoryQualitySample(day)?.map(({ box, label }) => (
              <button
                key={box}
                type="button"
                disabled={pending}
                onClick={() => onAction({ type: "pick", at, box })}
              >
                Thùng giấy số {box}: <Phrase {...label} />
              </button>
            ))}
          </>
        ) : (
          <p>Hãy đến bàn kiểm tra nhãn để tìm thùng giấy ghi sai màu.</p>
        ))}
      {stage === "carrying" &&
        (zone ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => onAction({ type: "park", at })}
          >
            Đặt thùng giấy vào khu vực chờ xử lý
          </button>
        ) : (
          <p>
            Bạn đang cầm một thùng giấy. Hãy mang thùng đến khu vực chờ xử lý.
          </p>
        ))}
      {stage === "parked" &&
        (supervisor ? (
          <>
            <p>
              Bạn đã đặt thùng giấy vào khu vực chờ xử lý. Bạn sẽ làm gì tiếp
              theo?
            </p>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                onAction({ type: "report", at, decision: "release" })
              }
            >
              Đề nghị gửi thùng giấy đi ngay
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                onAction({ type: "report", at, decision: "relabel" })
              }
            >
              Đề nghị tự thay nhãn rồi gửi thùng giấy đi
            </button>
            {(["report", "alternateReport"] as const).map((wording) => (
              <button
                key={wording}
                type="button"
                disabled={pending}
                onClick={() =>
                  onAction({
                    type: "report",
                    at,
                    decision: "ask-supervisor",
                    wording,
                  })
                }
              >
                <Phrase {...language[wording]} />
              </button>
            ))}
          </>
        ) : (
          <p>
            Thùng giấy đã nằm ở khu vực chờ xử lý. Hãy quay lại gặp quản ca Lâm
            để báo cáo.
          </p>
        ))}
      {stage === "reported" && (
        <p>
          Bạn đã báo cho quản ca Lâm. Thùng giấy vẫn ở khu vực chờ xử lý; bạn
          không cần gửi đi hay tự thay nhãn.
        </p>
      )}
      <button type="button" onClick={onClose}>
        Đóng bài thực hành
      </button>
    </section>
  );
}

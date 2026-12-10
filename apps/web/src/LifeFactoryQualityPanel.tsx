import { useId, type FormEvent } from "react";
import {
  factoryQualityDay,
  factoryQualityLanguage,
  factoryQualitySample,
  factoryQualityTargets,
  type advanceFactoryQuality,
  type FactoryQualityAction,
  type FactoryQualityAttempt,
  type FactoryQualityCompletion,
} from "../../../packages/core/life-factory-quality.ts";
type Feedback = ReturnType<typeof advanceFactoryQuality>["state"];
type Report = Extract<FactoryQualityAction, { type: "report" }>;
export type LifeFactoryQualityPanelProps = Readonly<{
  context: unknown;
  clock: unknown;
  at: FactoryQualityAction["at"];
  attempt: FactoryQualityAttempt | null;
  completion: FactoryQualityCompletion | null;
  feedback?: Feedback;
  pending?: boolean;
  onAction: (action: FactoryQualityAction) => void;
  onClose: () => void;
  onQuarantine: () => void;
}>;
const messages: Partial<Record<Feedback, string>> = {
  "already-inspected": "Bạn đã đọc nhãn trên thùng giấy này.",
  "already-reported": "Bạn đã báo cáo kết quả kiểm tra của ca này.",
  "inspect-first":
    "Bạn hãy quay lại bàn kiểm tra để đọc nhãn trên cả bốn thùng giấy.",
  "wrong-count":
    "Số thùng bạn báo chưa khớp. Hãy đếm lại tổng số thùng đã kiểm tra và số thùng ghi sai màu trên nhãn.",
  "wrong-box":
    "Bạn chưa chọn đúng thùng ghi sai màu. Hãy đối chiếu chữ trên nhãn của từng thùng.",
  "wrong-reason":
    "Lý do bạn báo chưa khớp với mẫu. Hãy xem lại nhãn và tình trạng của các thùng giấy.",
  closed:
    "Bài thực hành này chỉ mở trong ca của nhân viên nhà máy tại phòng kiểm tra nhãn.",
  unavailable:
    "Không đọc được tiến độ của ca thực hành. Hệ thống chưa ghi đè dữ liệu đã lưu.",
  stale:
    "Thao tác này không còn phù hợp với bước hiện tại. Hãy mở lại điểm tương tác trong phòng.",
};
function FactoryLine({
  line,
}: {
  line: { zh: string; pinyin: string; vi: string };
}) {
  return (
    <p>
      <span lang="zh-Hans">{line.zh}</span>
      <br />
      <span lang="zh-Latn">{line.pinyin}</span>
      <br />
      {line.vi}
    </p>
  );
}
function ReportForm({
  disabled,
  onReport,
}: {
  disabled: boolean;
  onReport: (action: Report) => void;
}) {
  const id = useId();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;
    const data = new FormData(event.currentTarget);
    const totalText = data.get("total");
    const mismatchText = data.get("mismatches");
    const total = Number(totalText);
    const mismatches = Number(mismatchText);
    const mismatchedBox = Number(data.get("box"));
    const reason = data.get("reason");
    const wording = data.get("wording");
    if (
      !totalText ||
      !mismatchText ||
      !Number.isInteger(total) ||
      !Number.isInteger(mismatches) ||
      (mismatchedBox !== 1 &&
        mismatchedBox !== 2 &&
        mismatchedBox !== 3 &&
        mismatchedBox !== 4) ||
      (reason !== "wrong-label-color" &&
        reason !== "damaged-box" &&
        reason !== "missing-box") ||
      (wording !== "standard" && wording !== "alternative")
    )
      return;
    onReport({
      type: "report",
      at: factoryQualityTargets.supervisor,
      total,
      mismatches,
      mismatchedBox,
      reason,
      wording,
    });
  }
  return (
    <form onSubmit={submit}>
      <fieldset disabled={disabled} style={{ minWidth: 0 }}>
        <legend>Báo cáo cho quản ca Lâm</legend>
        <div style={{ display: "grid", gap: "0.45rem" }}>
          <label htmlFor={id + "-total"}>
            Bạn đã kiểm tra bao nhiêu thùng giấy?
          </label>
          <input
            id={id + "-total"}
            name="total"
            type="number"
            inputMode="numeric"
            min="0"
            max="9"
            required
          />
          <label htmlFor={id + "-mismatches"}>
            Có bao nhiêu thùng giấy ghi sai màu trên nhãn?
          </label>
          <input
            id={id + "-mismatches"}
            name="mismatches"
            type="number"
            inputMode="numeric"
            min="0"
            max="9"
            required
          />
          <label htmlFor={id + "-box"}>Thùng giấy nào có nhãn sai?</label>
          <select id={id + "-box"} name="box" defaultValue="" required>
            <option value="">Chọn vị trí thùng giấy</option>
            {[1, 2, 3, 4].map((box) => (
              <option key={box} value={box}>
                Thùng giấy số {box}
              </option>
            ))}
          </select>
          <label htmlFor={id + "-reason"}>
            Bạn phát hiện vấn đề gì ở thùng giấy này?
          </label>
          <select id={id + "-reason"} name="reason" defaultValue="" required>
            <option value="">Chọn lý do phát hiện</option>
            <option value="wrong-label-color">Nhãn ghi sai màu.</option>
            <option value="damaged-box">Thùng giấy bị hỏng.</option>
            <option value="missing-box">Thiếu một thùng giấy.</option>
          </select>
          <label htmlFor={id + "-wording"}>
            Bạn muốn diễn đạt báo cáo theo cách nào?
          </label>
          <select id={id + "-wording"} name="wording" defaultValue="standard">
            <option value="standard">Nêu ngắn gọn số lượng và lỗi</option>
            <option value="alternative">Đối chiếu các thùng đúng và sai</option>
          </select>
          <button type="submit">Gửi báo cáo cho quản ca</button>
        </div>
      </fieldset>
    </form>
  );
}
/** Caller supplies the actual interaction target, dialog and validated saved completion. */
export function LifeFactoryQualityPanel({
  context,
  clock,
  at,
  attempt,
  completion,
  feedback,
  pending = false,
  onAction,
  onClose,
  onQuarantine,
}: LifeFactoryQualityPanelProps) {
  const title = useId();
  const day = factoryQualityDay(context, clock);
  const supervisor = at === factoryQualityTargets.supervisor;
  const bench = at === factoryQualityTargets.bench;
  const active = day !== undefined && attempt?.day === day ? attempt : null;
  const complete = day !== undefined && completion?.day === day;
  const sample = active ? (factoryQualitySample(active.day) ?? []) : [];
  const mask = active?.inspectedMask ?? 0;
  const checked = (box: number) => Boolean(mask & (1 << (box - 1)));
  const inspected = sample.filter(({ box }) => checked(box)).length;
  const blocked = pending || feedback === "unavailable";
  return (
    <section aria-labelledby={title}>
      <header>
        <h2 id={title}>
          {bench ? "Bàn kiểm tra nhãn thùng giấy" : "Thực hành với quản ca Lâm"}
        </h2>
        <button type="button" onClick={onClose}>
          Đóng
        </button>
      </header>
      <p role="status">
        {pending
          ? "Đang kiểm tra thao tác của bạn."
          : feedback && feedback !== "closed"
            ? messages[feedback]
            : null}
      </p>
      {!day || (!supervisor && !bench) ? (
        <p>{messages.closed}</p>
      ) : complete ? (
        <>
          <p>Bạn đã hoàn thành báo cáo kiểm tra nhãn của ca này.</p>
          {supervisor && (
            <button type="button" onClick={onQuarantine}>
              Xử lý thùng giấy có nhãn sai
            </button>
          )}
          <details>
            <summary>Xem hai cách báo cáo bằng tiếng Trung</summary>
            <FactoryLine line={factoryQualityLanguage.reports.standard} />
            <FactoryLine line={factoryQualityLanguage.reports.alternative} />
          </details>
        </>
      ) : supervisor ? (
        <>
          <FactoryLine line={factoryQualityLanguage.instruction} />
          {!active ? (
            <button
              type="button"
              disabled={blocked}
              onClick={() => onAction({ type: "receive", at })}
            >
              Nhận yêu cầu kiểm tra nhãn
            </button>
          ) : inspected !== sample.length ? (
            <p>Bạn hãy đến bàn kiểm tra để đọc nhãn trên từng thùng giấy.</p>
          ) : (
            <ReportForm key={day} disabled={blocked} onReport={onAction} />
          )}
        </>
      ) : !active ? (
        <p>
          Bạn hãy gặp quản ca Lâm để nhận yêu cầu trước khi kiểm tra các thùng
          giấy.
        </p>
      ) : (
        <>
          <p>
            Bạn đã đọc nhãn trên {inspected} trong {sample.length} thùng giấy.
          </p>
          <ol style={{ display: "grid", gap: "0.45rem" }}>
            {sample.map(({ box, label }) => (
              <li key={box}>
                <button
                  type="button"
                  disabled={blocked || checked(box)}
                  onClick={() => onAction({ type: "inspect", at, box })}
                >
                  {checked(box)
                    ? `Đã đọc nhãn thùng giấy số ${box}`
                    : `Đọc nhãn thùng giấy số ${box}`}
                </button>
                {checked(box) && <FactoryLine line={label} />}
              </li>
            ))}
          </ol>
          {inspected === sample.length && (
            <p>Bạn hãy quay lại gặp quản ca Lâm để báo kết quả.</p>
          )}
        </>
      )}
    </section>
  );
}

import { lifeSunBirthdayGreeting } from "./life-sun-birthday.ts";

export type SunBirthdayStage =
  | "offered"
  | "accepted"
  | "ready"
  | "declined"
  | "delivered";
export type SunBirthdayTarget = "sun" | "life-sun-birthday-card";
export type SunBirthdayPanelAction =
  | "accept"
  | "decline"
  | "choose-card"
  | "deliver";

export function LifeSunBirthdayPanel({
  at,
  stage,
  busy,
  hint,
  onAct,
  onClose,
}: {
  at: SunBirthdayTarget;
  stage: SunBirthdayStage;
  busy: boolean;
  hint?: string;
  onAct: (action: SunBirthdayPanelAction) => void;
  onClose: () => void;
}) {
  const atSun = at === "sun";
  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label="Sinh nhật của Tôn Mỹ"
      aria-busy={busy}
    >
      <h2>{atSun ? "Sinh nhật của Tôn Mỹ" : "Thiệp chúc mừng sinh nhật"}</h2>
      {hint && <p role="status">{hint}</p>}
      {stage === "offered" && atSun && (
        <>
          <p>
            <strong>Tôn Mỹ:</strong> Hôm nay là sinh nhật tôi. Nếu bạn muốn, bạn
            có thể làm một tấm thiệp ở bàn thiệp trong chợ. Không cần mua quà
            đâu.
          </p>
          <button type="button" disabled={busy} onClick={() => onAct("accept")}>
            Làm thiệp
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onAct("decline")}
          >
            Không tham gia
          </button>
        </>
      )}
      {stage === "accepted" &&
        (atSun ? (
          <p>Bạn có thể tới bàn thiệp trong chợ để chọn lời chúc.</p>
        ) : (
          <>
            <p>Chọn lời chúc để viết lên thiệp cho Tôn Mỹ.</p>
            <p lang="zh-Hans">{lifeSunBirthdayGreeting.zh}</p>
            <p lang="zh-Latn">{lifeSunBirthdayGreeting.pinyin}</p>
            <button
              type="button"
              disabled={busy}
              onClick={() => onAct("choose-card")}
            >
              {lifeSunBirthdayGreeting.vi}
            </button>
          </>
        ))}
      {stage === "ready" &&
        (atSun ? (
          <>
            <p>Tấm thiệp đã sẵn sàng. Bạn có thể trao tận tay Tôn Mỹ.</p>
            <button
              type="button"
              disabled={busy}
              onClick={() => onAct("deliver")}
            >
              Trao thiệp
            </button>
          </>
        ) : (
          <p>Bạn hãy mang tấm thiệp tới chỗ Tôn Mỹ trong chợ.</p>
        ))}
      {stage === "declined" && (
        <p>Tôn Mỹ hiểu lựa chọn của bạn. Bạn có thể tiếp tục tham quan chợ.</p>
      )}
      {stage === "delivered" && (
        <p>
          <strong>Tôn Mỹ:</strong> Cảm ơn bạn về tấm thiệp sinh nhật! Tôi vẫn
          nhớ lời chúc của bạn.
        </p>
      )}
      <button type="button" onClick={onClose}>
        Đóng
      </button>
    </section>
  );
}

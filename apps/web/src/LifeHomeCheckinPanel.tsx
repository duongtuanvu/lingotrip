import type { readLifeHomeCheckin } from "./life-home-checkin.ts";
import {
  lifeHomeCheckinCopy,
  type LifeHomeCheckinReplyId,
} from "./life-home-checkin-copy.ts";

export type HomeCheckinPanelAction =
  | { type: "choose"; contact: "relative" | "friend" }
  | { type: "decline" | "revisit" }
  | { type: "reply"; replyId: LifeHomeCheckinReplyId };

type Line = { zh: string; pinyin: string; vi: string };
function CheckinLine({ zh, pinyin, vi }: Line) {
  return (
    <p>
      <span lang="zh-Hans">{zh}</span> <span lang="zh-Latn">({pinyin})</span>
      <br />
      {vi}
    </p>
  );
}

export function LifeHomeCheckinPanel({
  view,
  busy,
  notice,
  act,
}: {
  view: ReturnType<typeof readLifeHomeCheckin> | undefined;
  busy: boolean;
  notice: string;
  act: (action: HomeCheckinPanelAction) => void;
}) {
  const topic =
    view?.state === "chosen" || view?.state === "completed"
      ? view.topic
      : undefined;
  const message = topic ? lifeHomeCheckinCopy[topic] : undefined;
  const selected =
    message && view?.state === "completed"
      ? message.replies.find(({ id }) => id === view.replyId)
      : undefined;
  return (
    <section aria-label="Hỏi thăm trong Life" aria-busy={busy}>
      <h3>Hỏi thăm trong Life</h3>
      <p>
        Đây là một cuộc trò chuyện hư cấu trong game. Bạn không cần dùng số điện
        thoại hay liên hệ thật.
      </p>
      {(!view || view.state === "unavailable") && (
        <p>
          Khi đã thuê và đang ở trong căn hộ, bạn có thể chọn hỏi thăm người
          thân hoặc bạn bè.
        </p>
      )}
      {view?.state === "offered" && (
        <>
          <p>Bạn muốn hỏi thăm ai hôm nay? Bạn cũng có thể để lúc khác.</p>
          <div className="life-phone-study-actions">
            <button
              type="button"
              disabled={busy}
              onClick={() => act({ type: "choose", contact: "relative" })}
            >
              Người thân
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => act({ type: "choose", contact: "friend" })}
            >
              Bạn bè
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => act({ type: "decline" })}
            >
              Để lúc khác
            </button>
          </div>
        </>
      )}
      {view?.state === "declined" && (
        <>
          <p>
            Bạn đã chọn để lúc khác. Bạn có thể chọn lại bất cứ khi nào ở trong
            căn hộ.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => act({ type: "revisit" })}
          >
            Chọn lại
          </button>
        </>
      )}
      {view?.state === "chosen" && message && (
        <>
          <h4>{view.contact === "relative" ? "Người thân" : "Bạn bè"}</h4>
          <CheckinLine {...message.prompt} />
          {message.replies.map((reply) => (
            <div key={reply.id}>
              <p lang="zh-Hans">{reply.zh}</p>
              <p lang="zh-Latn">{reply.pinyin}</p>
              <button
                type="button"
                disabled={busy}
                onClick={() => act({ type: "reply", replyId: reply.id })}
              >
                {reply.vi}
              </button>
            </div>
          ))}
          <button
            type="button"
            disabled={busy}
            onClick={() => act({ type: "decline" })}
          >
            Để lúc khác
          </button>
        </>
      )}
      {view?.state === "completed" && selected && (
        <>
          <h4>Đã hỏi thăm</h4>
          <CheckinLine {...selected} />
          <CheckinLine {...selected.acknowledgment} />
        </>
      )}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}

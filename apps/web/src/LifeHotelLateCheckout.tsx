import { useRef, useState } from "react";
import {
  lateCheckoutPolicy,
  lateCheckoutTargets,
  type LateCheckoutAction,
} from "../../../packages/core/life-hotel-late-checkout.ts";
import type { CheckoutWorkContext } from "./life-hotel-checkout-work.ts";
import {
  readHotelLateCheckout,
  writeHotelLateCheckout,
} from "./life-hotel-late-checkout.ts";

const request = {
  zh: "请问，我可以下午三点退房吗？",
  pinyin: "Qǐngwèn, wǒ kěyǐ xiàwǔ sān diǎn tuìfáng ma?",
  vi: "Xin hỏi, tôi có thể trả phòng lúc 3 giờ chiều (15:00) không?",
};
const response = {
  zh: "抱歉，最晚下午两点退房。您可以先退房，再把行李寄存在前台。",
  pinyin:
    "Bàoqiàn, zuìwǎn xiàwǔ liǎng diǎn tuìfáng. Nín kěyǐ xiān tuìfáng, zài bǎ xíngli jìcún zài qiántái.",
  vi: "Rất tiếc, muộn nhất là 2 giờ chiều (14:00). Quý khách có thể trả phòng trước rồi gửi hành lý tại quầy lễ tân.",
};

export function LifeHotelLateCheckout({
  scope,
  storage,
  at,
}: {
  scope: CheckoutWorkContext;
  storage: Pick<Storage, "getItem" | "setItem">;
  at: "wang" | "guest-services";
}) {
  const [view, setView] = useState(() => readHotelLateCheckout(scope, storage));
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  async function act(action: LateCheckoutAction) {
    if (view.state !== "ready" || pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const result = await writeHotelLateCheckout(
        scope,
        view.stage,
        action,
        storage,
        navigator.locks,
      );
      setView(readHotelLateCheckout(scope, storage));
      setFeedback(
        result.state === "wrong"
          ? "15:00 muộn hơn giới hạn 14:00. 三点 là 3 giờ; 两点 là 2 giờ. Hãy đề xuất gửi hành lý thay vì hẹn quá giờ."
          : result.state === "changed"
            ? "Tiến độ đã đổi. Bạn đang xem bước mới nhất."
            : result.state === "ready"
              ? ""
              : "Chưa ghi được tiến độ. Bạn có thể mở lại và thử tiếp.",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const stage = view.state === "ready" ? view.stage : undefined;
  return (
    <section
      className="word-card conversation"
      aria-label="Ca lễ tân: trả phòng muộn"
    >
      {!stage && (
        <p role="status">
          Chưa đọc được ca trả phòng muộn. Bản lưu đang có không bị ghi đè.
        </p>
      )}
      {stage && at === lateCheckoutTargets.policy && (
        <>
          <p>
            Giờ trả phòng thông thường:{" "}
            <strong>{lateCheckoutPolicy.standard}</strong>.
          </p>
          <p>
            Khách trong tình huống này có thể trả phòng muộn nhất lúc{" "}
            <strong>{lateCheckoutPolicy.latest}</strong>.
          </p>
          <p>Sau khi trả phòng, khách có thể gửi hành lý tại quầy lễ tân.</p>
          {stage === "requested" ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void act({ at, type: "read-policy" })}
            >
              Đã kiểm tra giờ trả phòng
            </button>
          ) : (
            <p role="status">Bạn đã kiểm tra giờ trả phòng.</p>
          )}
        </>
      )}
      {stage && at === lateCheckoutTargets.host && (
        <>
          {stage === "available" && (
            <>
              <p>
                Vương Lệ: Có khách muốn trả phòng muộn. Bạn hãy nghe yêu cầu rồi
                kiểm tra chính sách trước khi hẹn giờ.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => void act({ at, type: "receive" })}
              >
                Nhận yêu cầu của khách
              </button>
            </>
          )}
          {stage !== "completed" && (
            <>
              <p lang="zh-Hans">{request.zh}</p>
              <p lang="zh-Latn">{request.pinyin}</p>
              <p>{request.vi}</p>
            </>
          )}
          {stage === "requested" && (
            <p>
              Bạn hãy đến Bảng dịch vụ khách sạn để kiểm tra giờ trả phòng muộn
              nhất.
            </p>
          )}
          {stage === "policy-read" && (
            <>
              <p>Bạn sẽ trả lời thế nào khi khách muốn trả phòng lúc 15:00?</p>
              <div className="conversation-choices">
                <button
                  type="button"
                  aria-label="Đồng ý cho khách trả phòng lúc 15:00"
                  disabled={busy}
                  onClick={() =>
                    void act({ at, type: "answer", choice: "allow-15" })
                  }
                >
                  <span lang="zh-Hans">好的，您可以下午三点退房。</span>
                  <br />
                  <span lang="zh-Latn">
                    Hǎo de, nín kěyǐ xiàwǔ sān diǎn tuìfáng.
                  </span>
                  <br />
                  Đồng ý cho khách trả phòng lúc 15:00
                </button>
                <button
                  type="button"
                  aria-label="Hẹn trả phòng chậm nhất 14:00 và hướng dẫn gửi hành lý"
                  disabled={busy}
                  onClick={() =>
                    void act({ at, type: "answer", choice: "limit-14" })
                  }
                >
                  <span lang="zh-Hans">{response.zh}</span>
                  <br />
                  <span lang="zh-Latn">{response.pinyin}</span>
                  <br />
                  Hẹn trả phòng chậm nhất 14:00 và hướng dẫn gửi hành lý
                </button>
              </div>
            </>
          )}
          {stage === "completed" && (
            <>
              <p role="status">
                Đã xác nhận cách xử lý yêu cầu trả phòng muộn.
              </p>
              <p lang="zh-Hans">{response.zh}</p>
              <p lang="zh-Latn">{response.pinyin}</p>
              <p>{response.vi}</p>
            </>
          )}
        </>
      )}
      {feedback && <p role="status">{feedback}</p>}
    </section>
  );
}

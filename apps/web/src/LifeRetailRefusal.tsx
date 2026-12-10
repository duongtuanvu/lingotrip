import { useRef, useState } from "react";
import {
  retailRefusalLanguage as language,
  retailRefusalTargets as targets,
  type RetailRefusalAction,
} from "../../../packages/core/life-retail-refusal.ts";
import {
  readRetailRefusal,
  writeRetailRefusal,
  type RetailRefusalScope,
} from "./life-retail-refusal-storage.ts";

type Status = Exclude<
  Awaited<ReturnType<typeof writeRetailRefusal>>["state"],
  "saved"
>;
const words: Record<Status, string> = {
  "already-closed":
    "Bạn đã xác nhận khách không mua hàng. Không có khoản thanh toán.",
  "customer-declined":
    "Khách đã từ chối hai chai nước, nên bạn không đóng hàng hoặc thu tiền.",
  "wrong-quantity": "Bạn cần nhắc đến hai chai nước, không phải một chai.",
  "wrong-stock":
    "Kệ không còn sữa. Hãy nói rõ cửa hàng đã hết sữa trước khi đề nghị đổi hàng.",
  stale: "Bước này không còn phù hợp. Hãy xem hướng dẫn hiện tại.",
  closed: "Bài thực hành chỉ mở trong ca làm việc tại cửa hàng tiện lợi.",
  prerequisite:
    "Hãy hoàn tất tình huống đổi hàng đầu tiên ở quầy trước khi tiếp khách mới.",
  unavailable:
    "Chưa thể đọc hoặc lưu tiến độ. Hãy mở lại bài thực hành để thử lại.",
};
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
      {pinyin}
      <br />
      {vi}
    </span>
  );
}

export function LifeRetailRefusal({
  scope,
  at,
  storage,
  close,
  onProgressChanged,
}: {
  scope: RetailRefusalScope;
  at: RetailRefusalAction["at"];
  storage: Pick<Storage, "getItem" | "setItem">;
  close: () => void;
  onProgressChanged?: () => void;
}) {
  const [view, setView] = useState(() => readRetailRefusal(scope, storage));
  const [status, setStatus] = useState<Status>();
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  async function act(action: RetailRefusalAction) {
    if (view.state !== "ready" || action.at !== at || busy.current) return;
    busy.current = true;
    setPending(true);
    try {
      const result = await writeRetailRefusal(
        scope,
        view.day,
        action,
        storage,
        globalThis.navigator?.locks,
      );
      setView(readRetailRefusal(scope, storage));
      setStatus(result.state === "saved" ? undefined : result.state);
      if (result.state === "saved") onProgressChanged?.();
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  const button = (
    action: RetailRefusalAction,
    label: React.ReactNode,
    key?: string,
  ) => (
    <button
      key={key}
      type="button"
      disabled={pending}
      onClick={() => void act(action)}
    >
      {label}
    </button>
  );
  const stage = view.state === "ready" ? view.stage : undefined;
  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label="Tiếp khách khi hết sữa"
      aria-busy={pending}
    >
      <h2>Tiếp khách khi hết sữa</h2>
      <p role="status">
        {view.state !== "ready"
          ? words[view.state]
          : status
            ? words[status]
            : ""}
      </p>
      {view.state === "ready" && (
        <>
          {!stage &&
            (at === targets.manager ? (
              <>
                <p>
                  Quản lý Kiều nhờ bạn tiếp một khách mới. Bạn hãy nghe khách
                  hỏi mua gì.
                </p>
                <Phrase {...language.request} />
                {button({ type: "receive", at }, "Nhận yêu cầu của khách mới")}
              </>
            ) : (
              <p>Hãy gặp quản lý Kiều để nhận yêu cầu của khách mới.</p>
            ))}
          {stage === "requested" &&
            (at === targets.shelf ? (
              <>
                <p>
                  Hãy xem nhãn và kiểm tra số chai còn trên kệ trước khi báo cho
                  khách.
                </p>
                {button(
                  { type: "check-stock", at },
                  "Kiểm tra kệ sữa và kệ nước",
                )}
              </>
            ) : (
              <p>Hãy đến kệ sữa và kệ nước để kiểm tra hàng.</p>
            ))}
          {stage === "stock-checked" &&
            (at === targets.counter ? (
              <>
                <p>
                  Kệ đã hết sữa nhưng còn hai chai nước. Bạn sẽ nói thế nào để
                  khách tự quyết định?
                </p>
                {button(
                  { type: "offer", at, choice: "milk-in-stock" },
                  "Báo với khách là vẫn còn hai chai sữa",
                )}
                {button(
                  { type: "offer", at, choice: "one-water" },
                  "Đề nghị khách đổi sang một chai nước",
                )}
                {button(
                  { type: "offer", at, choice: "two-water" },
                  <Phrase {...language.offer} />,
                )}
              </>
            ) : (
              <p>
                Hãy đến quầy thu ngân để báo cho khách biết cửa hàng đã hết sữa.
              </p>
            ))}
          {stage === "declined" &&
            (at === targets.counter ? (
              <>
                <Phrase {...language.refusal} />
                <p>Khách không muốn đổi hàng. Bạn sẽ xác nhận thế nào?</p>
                {button(
                  { type: "confirm", at, choice: "pack-water" },
                  "Đóng gói hai chai nước cho khách",
                )}
                {button(
                  { type: "confirm", at, choice: "charge-water" },
                  "Thu tiền hai chai nước",
                )}
                {button(
                  { type: "confirm", at, choice: "confirm-one-water" },
                  "Xác nhận khách không mua một chai nước",
                )}
                {(["confirm", "alternateConfirm"] as const).map((choice) =>
                  button(
                    { type: "confirm", at, choice },
                    <Phrase {...language[choice]} />,
                    choice,
                  ),
                )}
              </>
            ) : (
              <p>
                Hãy quay lại quầy thu ngân để xác nhận quyết định của khách.
              </p>
            ))}
          {stage === "closed-no-sale" && <p>{words["already-closed"]}</p>}
        </>
      )}
      <button type="button" disabled={pending} onClick={close}>
        Đóng bài thực hành
      </button>
    </section>
  );
}

import { useRef, useState } from "react";
import {
  retailOrder,
  retailTargets,
  type RetailAction,
  type RetailChoice,
  type RetailContext,
  type RetailProduct,
  type RetailSpot,
} from "../../../packages/core/life-retail.ts";
import { inspectRetail, writeRetail } from "./life-retail-storage.ts";

const item: Record<RetailProduct, { vi: string; zh: string; pinyin: string }> =
  {
    water: { vi: "nước", zh: "水", pinyin: "shuǐ" },
    milk: { vi: "sữa", zh: "牛奶", pinyin: "niúnǎi" },
  };
const choices: readonly RetailChoice[] = [
  { product: "water", bottles: 1 },
  { product: "milk", bottles: 2 },
  { product: "water", bottles: 2 },
  { product: "milk", bottles: 1 },
];
const choiceText = ({ product, bottles }: RetailChoice) =>
  `${bottles} chai ${item[product].vi}`;

export function LifeRetailPanel({
  at,
  context,
  storage,
  close,
}: {
  at: RetailSpot;
  context: RetailContext;
  storage: Pick<Storage, "getItem" | "setItem">;
  close: () => void;
}) {
  const [view, setView] = useState(() => inspectRetail(context, storage));
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const order = view.state === "open" ? retailOrder(view.day) : undefined;
  const heading =
    at === retailTargets.manager
      ? "Kiều Tân · Chủ cửa hàng"
      : at === retailTargets.shelf
        ? "Kệ đồ uống"
        : "Bảng giá ở quầy thu ngân";
  async function act(action: RetailAction) {
    if (pending.current || view.state !== "open") return;
    pending.current = true;
    setBusy(true);
    try {
      const result = await writeRetail(
        context,
        view.day,
        action,
        storage,
        navigator.locks,
      );
      setView(inspectRetail(context, storage));
      setNotice(
        result.state === "wrong-product"
          ? "Bạn đã chọn nhầm loại đồ uống. Hãy đọc lại tên đồ uống trong câu của khách."
          : result.state === "wrong-quantity"
            ? "Bạn đã chọn nhầm số chai. 两瓶 (liǎng píng) nghĩa là hai chai."
            : result.state === "unavailable"
              ? "Chưa lưu được công việc. Hãy đóng bảng và thử lại."
              : result.state === "closed"
                ? "Ca làm đã đổi. Bạn có thể nhận việc trong ca kế tiếp."
                : result.state === "stale"
                  ? "Ca làm đã được cập nhật. Hãy kiểm tra lại bước hiện tại."
                  : "",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  function work() {
    if (view.state === "unavailable")
      return (
        <p>Chưa đọc được bản lưu ca làm. Không có dữ liệu nào bị ghi đè.</p>
      );
    if (view.state === "closed")
      return (
        <p>
          Ca cửa hàng diễn ra từ 08:00 đến 12:00, thứ Hai đến thứ Sáu theo giờ
          trong trò chơi.
        </p>
      );
    if (!order) return null;
    if (view.stage === "handed-over")
      return (
        <p>
          Kiều Tân đã nhận {choiceText(order)} tại quầy. Bạn đã hoàn thành yêu
          cầu của khách trong ca này.
        </p>
      );
    if (view.stage === "packed") {
      if (at === retailTargets.counter)
        return (
          <>
            <p>
              Đơn đã chuẩn bị: {choiceText(order)}. Hãy giao đơn tại quầy thu
              ngân.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void act({ type: "handoff", at })}
            >
              Bàn giao {choiceText(order)} tại quầy
            </button>
          </>
        );
      return (
        <p>
          Bạn đã chuẩn bị {choiceText(order)}. Hãy tới bảng giá ở quầy thu ngân
          để bàn giao.
        </p>
      );
    }
    if (view.stage === "requested" && at === retailTargets.shelf) {
      // Keep the source sentence visible on retries; avoid revealing the correct product.
      const o = item[order.product];
      return (
        <>
          <p>
            Khách nhờ: <span lang="zh-Hans">我想要两瓶{o.zh}。</span>
            <br />
            <span lang="zh-Latn">Wǒ xiǎng yào liǎng píng {o.pinyin}.</span>
          </p>
          <p>Khách cần loại đồ uống nào và bao nhiêu chai?</p>
          {choices.map((choice) => (
            <button
              key={choiceText(choice)}
              type="button"
              disabled={busy}
              onClick={() => void act({ type: "pack", at, choice })}
            >
              Chuẩn bị {choiceText(choice)}
            </button>
          ))}
        </>
      );
    }
    if (view.stage === "requested")
      return (
        <p>
          Hãy đến kệ đồ uống để đọc lời nhắn của khách và chuẩn bị đúng hàng.
        </p>
      );
    if (at === retailTargets.manager)
      return (
        <>
          <p>
            Kiều Tân: Một vị khách đang chờ ở quầy thu ngân. Bạn có thể giúp tôi
            đọc lời nhắn, chuẩn bị hàng rồi giao đơn được không?
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void act({ type: "receive", at })}
          >
            Nhận yêu cầu của khách
          </button>
        </>
      );
    return <p>Hãy gặp Kiều Tân để nhận yêu cầu của khách trước.</p>;
  }
  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label="Ca làm tại cửa hàng tiện lợi"
    >
      <strong>{heading}</strong>
      <button type="button" disabled={busy} onClick={close}>
        Đóng ca cửa hàng
      </button>
      {work()}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}

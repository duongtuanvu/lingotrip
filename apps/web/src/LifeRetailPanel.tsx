import { useRef, useState } from "react";
import {
  retailOrder,
  retailTargets,
  type RetailAction,
  type RetailChoice,
  type RetailContext,
  type RetailProduct,
  type RetailSpot,
  type RetailSubstituteAction,
} from "../../../packages/core/life-retail.ts";
import {
  inspectRetail,
  inspectRetailSubstitute,
  writeRetail,
  writeRetailSubstitute,
} from "./life-retail-storage.ts";

const substituteOffers = [
  {
    id: "milk-in-stock",
    zh: "牛奶还有，您稍等。",
    pinyin: "Niúnǎi hái yǒu, nín shāo děng.",
  },
  {
    id: "two-water",
    zh: "不好意思，牛奶卖完了。您要不要换成两瓶水？",
    pinyin:
      "Bù hǎoyìsi, niúnǎi mài wán le. Nín yào bu yào huàn chéng liǎng píng shuǐ?",
  },
  {
    id: "one-water",
    zh: "不好意思，牛奶卖完了。您要不要换成一瓶水？",
    pinyin:
      "Bù hǎoyìsi, niúnǎi mài wán le. Nín yào bu yào huàn chéng yì píng shuǐ?",
  },
] as const;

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
  onRefusal,
}: {
  at: RetailSpot;
  context: RetailContext;
  storage: Pick<Storage, "getItem" | "setItem">;
  close: () => void;
  onRefusal: () => void;
}) {
  const [view, setView] = useState(() => inspectRetail(context, storage));
  const [notice, setNotice] = useState("");
  const [substitute, setSubstitute] = useState(() =>
    inspectRetailSubstitute(context, storage),
  );
  const [substituteNotice, setSubstituteNotice] = useState("");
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
      setSubstitute(inspectRetailSubstitute(context, storage));
      setSubstituteNotice("");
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
  async function actSubstitute(action: RetailSubstituteAction) {
    if (
      pending.current ||
      (substitute.state !== "offered" && substitute.state !== "active")
    )
      return;
    pending.current = true;
    setBusy(true);
    try {
      const result = await writeRetailSubstitute(
        context,
        substitute.day,
        action,
        storage,
        navigator.locks,
      );
      setSubstitute(inspectRetailSubstitute(context, storage));
      setNotice("");
      setSubstituteNotice(
        result.state === "wrong-stock"
          ? "Kệ đã hết sữa. Bạn không nên nói với khách rằng cửa hàng vẫn còn sữa."
          : result.state === "wrong-quantity"
            ? "Khách cần hai chai. Bạn hãy đề nghị đổi sang hai chai nước, không phải một chai."
            : result.state === "closed"
              ? "Ca làm đã đổi. Bạn có thể tiếp tục yêu cầu này trong ca sau."
              : result.state !== "saved"
                ? "Chưa ghi được bước này. Hãy kiểm tra lại tiến độ trước khi thử lại."
                : "",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function substituteWork() {
    if (substitute.state === "offered" && at === retailTargets.manager)
      return (
        <>
          <p>
            Kiều Tân: Có một vị khách khác cần hai chai sữa. Bạn có thể nhận
            việc và kiểm tra kệ trước khi trả lời khách không?
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void actSubstitute({ type: "request", at })}
          >
            Nhận yêu cầu đổi đồ uống
          </button>
        </>
      );
    if (substitute.state !== "active") return null;
    switch (substitute.ticket.stage) {
      case "requested":
        return at === retailTargets.shelf ? (
          <>
            <p>
              Khách nhờ: <span lang="zh-Hans">我想要两瓶牛奶。</span>{" "}
              <small lang="zh-Latn">Wǒ xiǎng yào liǎng píng niúnǎi.</small>
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void actSubstitute({ type: "check-stock", at })}
            >
              Kiểm tra sữa trên kệ
            </button>
          </>
        ) : (
          <p>
            Khách muốn hai chai sữa. Hãy đến kệ đồ uống kiểm tra trước khi trả
            lời khách.
          </p>
        );
      case "stock-checked":
        return at === retailTargets.counter ? (
          <>
            <p>
              Kệ đã hết sữa nhưng vẫn còn nước. Bạn sẽ đề nghị khách đổi đồ uống
              thế nào?
            </p>
            {substituteOffers.map(({ id, zh, pinyin }) => (
              <button
                key={id}
                type="button"
                disabled={busy}
                onClick={() =>
                  void actSubstitute({ type: "offer", at, choice: id })
                }
              >
                <span lang="zh-Hans">{zh}</span>{" "}
                <small lang="zh-Latn">{pinyin}</small>
              </button>
            ))}
          </>
        ) : (
          <p>
            Kệ đã hết sữa nhưng vẫn còn nước. Hãy gặp khách ở quầy để hỏi họ có
            muốn đổi sang hai chai nước không.
          </p>
        );
      case "consented":
        return (
          <>
            <p>
              Khách đồng ý: <span lang="zh-Hans">好的，那就拿两瓶水吧。</span>{" "}
              <small lang="zh-Latn">
                Hǎo de, nà jiù ná liǎng píng shuǐ ba.
              </small>{" "}
              Được, vậy lấy hai chai nước nhé.
            </p>
            {at === retailTargets.shelf ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void actSubstitute({ type: "pack", at })}
              >
                Chuẩn bị hai chai nước thay thế
              </button>
            ) : (
              <p>Hãy trở về kệ đồ uống để chuẩn bị hai chai nước.</p>
            )}
          </>
        );
      case "packed":
        return at === retailTargets.counter ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void actSubstitute({ type: "handoff", at })}
          >
            Bàn giao hai chai nước thay thế
          </button>
        ) : (
          <p>
            Bạn đã chuẩn bị hai chai nước. Hãy mang chúng đến quầy thu ngân để
            bàn giao.
          </p>
        );
      case "handed-over":
        return at === retailTargets.manager || at === retailTargets.counter ? (
          <>
            <p>
              Khách đã nhận hai chai nước thay cho sữa. Bạn đã hoàn thành yêu
              cầu đổi đồ uống.
            </p>
            {at === retailTargets.manager && (
              <button type="button" onClick={onRefusal}>
                Tiếp khách khi hết sữa
              </button>
            )}
          </>
        ) : null;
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
  const substituteContent = substituteWork();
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
      {(substituteContent || substituteNotice) && (
        <section aria-label="Đề nghị đổi đồ uống">
          {substituteContent}
          {substituteNotice && <p role="status">{substituteNotice}</p>}
        </section>
      )}
    </section>
  );
}

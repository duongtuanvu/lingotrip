import { useRef, useState } from "react";
import {
  restaurantAmendmentOrders,
  restaurantOrderFor,
  restaurantWorkTargets,
  type RestaurantDish,
  type RestaurantOrder,
  type RestaurantPreference,
  type RestaurantServing,
  type RestaurantWorkAction,
  type RestaurantWorkContext,
  type RestaurantWorkSpot,
} from "../../../packages/core/life-restaurant-work.ts";
import {
  inspectRestaurantWork,
  writeRestaurantWork,
} from "./life-restaurant-work-storage.ts";

const menus: Record<
  RestaurantDish,
  { vi: string; zh: string; pinyin: string }
> = {
  "tomato-egg": {
    vi: "mì trứng cà chua",
    zh: "西红柿鸡蛋面",
    pinyin: "xīhóngshì jīdànmiàn",
  },
  beef: { vi: "mì bò", zh: "牛肉面", pinyin: "niúròumiàn" },
};
const preferences: Record<
  RestaurantPreference,
  { vi: string; zh: string; pinyin: string }
> = {
  "no-scallion": {
    vi: "không cho hành lá",
    zh: "不要放葱",
    pinyin: "bú yào fàng cōng",
  },
  "less-chili": { vi: "cho ít ớt", zh: "少放辣椒", pinyin: "shǎo fàng làjiāo" },
  "as-usual": { vi: "giữ nguyên gia vị", zh: "", pinyin: "" },
};
const servings = [
  { dish: "beef", bowls: 2 },
  { dish: "tomato-egg", bowls: 1 },
  { dish: "beef", bowls: 1 },
  { dish: "tomato-egg", bowls: 2 },
] as const satisfies readonly RestaurantServing[];
const preferenceIds = ["less-chili", "as-usual", "no-scallion"] as const;
const describe = (s: RestaurantServing) => `${s.bowls} bát ${menus[s.dish].vi}`;
const describeOrder = (order: RestaurantOrder) =>
  `${describe(order)}, ${preferences[order.preference].vi}`;

export function LifeRestaurantWorkPanel({
  at,
  context,
  storage,
  close,
}: {
  at: RestaurantWorkSpot;
  context: RestaurantWorkContext;
  storage: Pick<Storage, "getItem" | "setItem">;
  close: () => void;
}) {
  const [view, setView] = useState(() =>
    inspectRestaurantWork(context, storage),
  );
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const order =
    view.state === "open" ? restaurantOrderFor(view.day) : undefined;
  const title =
    at === restaurantWorkTargets.manager
      ? "Cao Giai · Nhân viên nhà hàng"
      : at === restaurantWorkTargets.orderCard
        ? "Bàn giới thiệu món đạm"
        : "Quầy nhận món";
  async function act(action: RestaurantWorkAction) {
    if (pending.current || view.state !== "open") return;
    pending.current = true;
    setSaving(true);
    try {
      const result = await writeRestaurantWork(
        context,
        view.day,
        action,
        storage,
        navigator.locks,
      );
      setView(inspectRestaurantWork(context, storage));
      setFeedback(
        result.state === "wrong-dish"
          ? "Tên món chưa đúng. Bạn hãy đọc lại phần tên món sau chữ 碗 (wǎn)."
          : result.state === "wrong-count"
            ? "Số bát chưa đúng. 一碗 (yì wǎn) là một bát; 两碗 (liǎng wǎn) là hai bát."
            : result.state === "wrong-preference"
              ? "Ghi chú chưa đúng. 不要放 (bú yào fàng) nghĩa là đừng cho vào; 少放 (shǎo fàng) nghĩa là cho ít."
              : result.state === "closed"
                ? "Ca làm đã đổi. Bạn có thể nhận phiếu trong ca tiếp theo."
                : result.state === "unavailable"
                  ? "Chưa lưu được phiếu gọi món. Bạn có thể mở lại và thử lại."
                  : result.state === "stale"
                    ? "Phiếu gọi món đã được cập nhật. Hãy kiểm tra bước hiện tại."
                    : "",
      );
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }
  function amendment(stage: string) {
    const { original, revised } = restaurantAmendmentOrders;
    if (stage === "amendment-handed-over")
      return (
        <p>
          Bếp đã nhận phiếu đã sửa: {describeOrder(revised)}. Bếp không làm món
          trên phiếu cũ.
        </p>
      );
    if (stage === "amendment-confirmed") {
      if (at !== restaurantWorkTargets.pass)
        return <p>Bạn đã sửa phiếu. Hãy tới Quầy nhận món để báo bếp.</p>;
      return (
        <>
          <p>Hủy món trên phiếu cũ: {describeOrder(original)}.</p>
          <p>
            Chuyển cho bếp: <strong>{describeOrder(revised)}</strong>.
          </p>
          <button
            type="button"
            disabled={saving}
            onClick={() => void act({ type: "handoff", at })}
          >
            Bàn giao phiếu đã sửa
          </button>
        </>
      );
    }
    if (at !== restaurantWorkTargets.orderCard)
      return (
        <p>Hãy tới Bàn giới thiệu món đạm để đọc yêu cầu mới của khách.</p>
      );
    return (
      <>
        <p>
          <strong>Món ban đầu:</strong> {describeOrder(original)}.
        </p>
        <p>
          <strong>Yêu cầu mới:</strong>{" "}
          <span lang="zh-Hans">不好意思，我想换成两碗牛肉面，不要放葱。</span>
          <br />
          <span lang="zh-Latn">
            Bù hǎoyìsi, wǒ xiǎng huàn chéng liǎng wǎn niúròumiàn, bú yào fàng
            cōng.
          </span>
        </p>
        {stage === "amendment-received" ? (
          <>
            <p>Khách muốn đổi sang món gì và gọi bao nhiêu bát?</p>
            {servings.map((serving) => (
              <button
                key={describe(serving)}
                type="button"
                disabled={saving}
                onClick={() => void act({ type: "count", at, serving })}
              >
                {describe(serving)}
              </button>
            ))}
          </>
        ) : (
          <>
            <p>Khách muốn bếp ghi chú gì cho món mới?</p>
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void act({ type: "confirm", at, preference: "no-scallion" })
              }
            >
              Không cho hành lá
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void act({ type: "confirm", at, preference: "less-chili" })
              }
            >
              Cho ít ớt
            </button>
          </>
        )}
      </>
    );
  }
  function task() {
    if (view.state === "unavailable")
      return <p>Không đọc được bản lưu. Bản lưu hiện tại được giữ nguyên.</p>;
    if (view.state === "closed")
      return (
        <p>
          Ca nhà hàng diễn ra từ 08:00 đến 12:00, thứ Hai đến thứ Sáu theo giờ
          trong trò chơi.
        </p>
      );
    if (!order) return null;
    if (view.stage?.startsWith("amendment-")) return amendment(view.stage);

    const serving = describe(order);
    const preference = preferences[order.preference].vi;
    if (view.stage === "handed-over")
      return (
        <p>
          Cao Giai đã nhận phiếu {serving}, {preference}. Bạn đã hoàn thành việc
          ghi món trong ca này.
        </p>
      );
    if (view.stage === "confirmed") {
      if (at !== restaurantWorkTargets.pass)
        return (
          <p>
            Phiếu đã ghi {serving}, {preference}. Hãy tới quầy nhận món để bàn
            giao.
          </p>
        );
      return (
        <>
          <p>
            Phiếu chờ bàn giao: <strong>{serving}</strong>, {preference}. Khách
            đang chờ bếp chuẩn bị món.
          </p>
          <button
            type="button"
            disabled={saving}
            onClick={() => void act({ type: "handoff", at })}
          >
            Bàn giao phiếu cho bếp
          </button>
        </>
      );
    }
    if (view.stage === "received" || view.stage === "counted") {
      if (at !== restaurantWorkTargets.orderCard)
        return (
          <p>
            Hãy đến Bàn giới thiệu món đạm để đọc phiếu của khách và kiểm tra
            ghi chú gia vị.
          </p>
        );
      const count =
        order.bowls === 1
          ? { zh: "一", pinyin: "yì" }
          : { zh: "两", pinyin: "liǎng" };
      const dish = menus[order.dish];
      const note = preferences[order.preference];
      return (
        <>
          <p>
            Khách nhờ:{" "}
            <span lang="zh-Hans">
              我要{count.zh}碗{dish.zh}，{note.zh}。
            </span>
            <br />
            <span lang="zh-Latn">
              Wǒ yào {count.pinyin} wǎn {dish.pinyin}, {note.pinyin}.
            </span>
          </p>
          {view.stage === "received" ? (
            <>
              <p>Khách gọi món gì và bao nhiêu bát?</p>
              {servings.map((serving) => (
                <button
                  key={describe(serving)}
                  type="button"
                  disabled={saving}
                  onClick={() => void act({ type: "count", at, serving })}
                >
                  Ghi {describe(serving)}
                </button>
              ))}
            </>
          ) : (
            <>
              <p>Khách muốn bếp nêm gia vị như thế nào?</p>
              {preferenceIds.map((id) => (
                <button
                  key={id}
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void act({ type: "confirm", at, preference: id })
                  }
                >
                  Ghi chú: {preferences[id].vi}
                </button>
              ))}
            </>
          )}
        </>
      );
    }
    if (at !== restaurantWorkTargets.manager)
      return <p>Hãy gặp Cao Giai để nhận phiếu gọi món trước.</p>;
    return (
      <>
        <p>
          Cao Giai: Khách vừa gọi món. Bạn hãy kiểm tra món, số bát và ghi chú
          gia vị rồi chuyển phiếu cho bếp nhé.
        </p>
        <button
          type="button"
          disabled={saving}
          onClick={() => void act({ type: "receive", at })}
        >
          Nhận phiếu gọi món
        </button>
        {view.canAmend && (
          <>
            <p>
              Cao Giai: Có khách muốn đổi món sau khi mình ghi phiếu. Bếp chưa
              chuẩn bị món; bạn hãy kiểm tra yêu cầu mới trước khi báo bếp.
            </p>
            <button
              type="button"
              disabled={saving}
              onClick={() => void act({ type: "receive-amendment", at })}
            >
              Nhận yêu cầu đổi món
            </button>
          </>
        )}
      </>
    );
  }

  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label="Ca làm tại nhà hàng"
    >
      <strong>{title}</strong>
      <button type="button" disabled={saving} onClick={close}>
        Đóng bảng ca nhà hàng
      </button>
      {task()}
      {feedback && <p role="status">{feedback}</p>}
    </section>
  );
}

import { useRef, useState } from "react";
import {
  restaurantOrderFor,
  restaurantWorkTargets,
  type RestaurantDish,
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

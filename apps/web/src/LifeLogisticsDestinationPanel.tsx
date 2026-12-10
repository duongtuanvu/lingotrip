import { useRef, useState } from "react";
import {
  deliveryLabel,
  logisticsDestinationTargets as targets,
  nearLogisticsDestinationCart,
  type LogisticsDestinationAction,
} from "../../../packages/core/life-logistics-destination.ts";
import type { LogisticsContext } from "../../../packages/core/life-logistics-shift.ts";
import type { Point } from "../../../packages/core/world.ts";
import {
  inspectLogisticsDestination,
  writeLogisticsDestination,
} from "./life-logistics-destination-storage.ts";

export function LifeLogisticsDestinationPanel({
  at,
  scope,
  position,
  storage,
  close,
  onProgressChanged,
}: {
  at: LogisticsDestinationAction["at"];
  scope: LogisticsContext;
  position?: Point;
  storage: Pick<Storage, "getItem" | "setItem">;
  close: () => void;
  onProgressChanged: () => void;
}) {
  const [view, setView] = useState(() =>
    inspectLogisticsDestination(scope, storage),
  );
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  async function act(action: LogisticsDestinationAction) {
    if (
      pending.current ||
      (view.state !== "active" && view.state !== "offered")
    )
      return;
    pending.current = true;
    setBusy(true);
    try {
      const result = await writeLogisticsDestination(
        scope,
        view.day,
        action,
        storage,
        navigator.locks,
      );
      setView(inspectLogisticsDestination(scope, storage));
      switch (result.state) {
        case "saved":
          onProgressChanged();
          setNotice("");
          break;
        case "wrong-recipient":
        case "wrong-station":
        case "wrong-counter":
          setNotice(deliveryLabel.feedback[result.state]);
          break;
        case "not-at-cart":
          setNotice("Hãy đứng cạnh xe hàng trước khi đặt gói.");
          break;
        case "closed":
          setNotice("Ca làm đã đổi. Bạn có thể tiếp tục vào ca logistics sau.");
          break;
        default:
          setNotice(
            "Chưa lưu được thao tác này. Hãy kiểm tra bước hiện tại rồi thử lại.",
          );
      }
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function work() {
    if (view.state === "locked")
      return (
        <p>Bạn cần hoàn thành phiếu giao bị lệch và báo Tôn Mỹ duyệt trước.</p>
      );
    if (view.state === "closed")
      return (
        <p>
          Ca logistics ở chợ diễn ra từ 08:00 đến 12:00, thứ Hai đến thứ Sáu
          theo giờ trong trò chơi.
        </p>
      );
    if (view.state === "unavailable")
      return (
        <p>
          Chưa đọc được phiếu đối chiếu địa chỉ. Bản lưu cũ không bị ghi đè.
        </p>
      );
    if (view.state === "offered")
      return at === targets.manager ? (
        <>
          <p>
            Tôn Mỹ: Gói hàng đã đủ cân. Bạn giúp tôi đối chiếu người nhận và
            điểm giao trước khi đưa gói ra xe nhé?
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void act({ type: "receive", at })}
          >
            Nhận phiếu đối chiếu địa chỉ
          </button>
        </>
      ) : (
        <p>Hãy gặp Tôn Mỹ để nhận phiếu đối chiếu địa chỉ.</p>
      );

    switch (view.ticket.stage) {
      case "requested":
        return at === targets.bench ? (
          <>
            <p>
              Nhãn giao hàng:{" "}
              <span lang="zh-Hans">
                {deliveryLabel.chinese.recipient}{" "}
                {deliveryLabel.chinese.destination}
              </span>
              <br />
              <small lang="zh-Latn">{deliveryLabel.chinese.pinyin}</small>
            </p>
            <p>Phiếu nào khớp cả người nhận, tầng và quầy trên nhãn?</p>
            {deliveryLabel.options.map(({ id, vietnamese }) => (
              <button
                key={id}
                type="button"
                disabled={busy}
                onClick={() => void act({ type: "verify", at, choice: id })}
              >
                {vietnamese}
              </button>
            ))}
          </>
        ) : (
          <p>Hãy đến bàn đóng gói, đọc nhãn và đối chiếu điểm giao.</p>
        );
      case "label-checked":
        if (at !== targets.cart)
          return (
            <p>
              Nhãn đã khớp. Hãy đến xe hàng ở phía đông nam của chợ để đặt gói
              vào khu chờ.
            </p>
          );
        return position && nearLogisticsDestinationCart(position) ? (
          <>
            <p>
              Bạn đang ở cạnh xe hàng. Gói sẽ chờ bàn giao tại đây, chưa được
              gửi đi.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void act({ type: "stage", at, position })}
            >
              Đặt gói lên xe hàng
            </button>
          </>
        ) : (
          <p>Hãy đi sát xe hàng để đặt gói vào khu chờ.</p>
        );
      case "staged":
        return at === targets.manager ? (
          <>
            <p>
              Gói đã ở trên xe hàng. Hãy xác nhận với Tôn Mỹ rằng nhãn ghi đúng
              Chu Mẫn và quầy số 2.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void act({ type: "confirm", at })}
            >
              Xác nhận địa chỉ với Tôn Mỹ
            </button>
          </>
        ) : (
          <p>Gói đã ở trên xe. Hãy quay lại gặp Tôn Mỹ để xác nhận địa chỉ.</p>
        );
      case "confirmed":
        return (
          <p>
            Tôn Mỹ đã xác nhận địa chỉ. Gói đang chờ bàn giao cho người vận
            chuyển, chưa giao đến người nhận.
          </p>
        );
    }
  }

  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label="Đối chiếu địa chỉ nhận hàng"
    >
      <strong>Đối chiếu địa chỉ nhận hàng</strong>
      <button type="button" disabled={busy} onClick={close}>
        Đóng phiếu giao hàng
      </button>
      {work()}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}

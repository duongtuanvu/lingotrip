import { useState } from "react";
import {
  apartmentLease,
  apartmentRest,
  quoteApartmentLease,
  readApartmentLease,
  type ApartmentLeaseScope,
} from "../../../packages/core/life-apartment-lease.ts";
import {
  createLifeClock,
  readLifeCalendar,
} from "../../../packages/core/life-clock.ts";
import {
  lifeClockStorageKey,
  loadLifeClock,
  saveLifeClock,
} from "./life-clock-storage.ts";
import { loadLifeWallet, writeLifeWallet } from "./life-wallet-storage.ts";

export type ApartmentPanelMode = "lease" | "rest";
type StorageIO = Pick<Storage, "getItem" | "setItem">;
type Props = {
  mode: ApartmentPanelMode;
  scope: ApartmentLeaseScope;
  storage: StorageIO;
  onClose: () => void;
  onWallet: () => void;
  onClock: () => void;
};

function inspect(scope: ApartmentLeaseScope, storage: StorageIO) {
  const clock = loadLifeClock(scope, storage);
  const wallet = loadLifeWallet(scope, storage);
  const time =
    clock.state === "saved"
      ? clock.clock
      : clock.state === "empty"
        ? createLifeClock(480)
        : undefined;
  return { clock, wallet, time };
}

export function LifeApartmentPanel({
  mode,
  scope,
  storage,
  onClose,
  onWallet,
  onClock,
}: Props) {
  const [snapshot, setSnapshot] = useState(() => inspect(scope, storage));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const { wallet, time } = snapshot;
  const valid = wallet.state === "saved" && time;
  const stay = valid
    ? readApartmentLease(scope, wallet.inventory, time)
    : undefined;
  const offer =
    valid && mode === "lease"
      ? quoteApartmentLease(scope, wallet.inventory, time)
      : undefined;
  const rest =
    valid && mode === "rest"
      ? apartmentRest(scope, wallet.inventory, time)
      : undefined;
  const funds = wallet.state === "saved" ? wallet.inventory.fen : 0;
  const price = apartmentLease.priceFen / 100;
  async function pay() {
    const key = lifeClockStorageKey(scope);
    const locks = navigator.locks;
    if (busy || !offer || funds < offer.priceFen) return;
    if (!key || !locks) {
      setNotice("Thiết bị chưa lưu được lượt thuê.");
      return;
    }
    setBusy(true);
    try {
      const result = await locks.request(key, async () => {
        const { time } = inspect(scope, storage);
        return time
          ? writeLifeWallet(
              scope,
              { kind: "rent-apartment", quote: offer, clock: time },
              storage,
              locks,
            )
          : undefined;
      });
      setSnapshot(inspect(scope, storage));
      if (result?.state === "saved") {
        setNotice("Bạn đã thuê căn hộ. Bạn có thể nghỉ qua đêm tại giường.");
        onWallet();
      } else setNotice("Chưa đặt thuê. Hãy kiểm tra lại ngày thuê và số dư.");
    } catch {
      setNotice("Thiết bị chưa lưu được lượt thuê.");
    } finally {
      setBusy(false);
    }
  }
  async function sleep() {
    if (busy || !rest) return;
    const { wallet, time, clock } = inspect(scope, storage);
    const fresh =
      time && wallet.state === "saved"
        ? apartmentRest(scope, wallet.inventory, time)
        : undefined;
    if (!fresh || fresh.elapsedMinutes !== rest.elapsedMinutes) {
      setSnapshot(inspect(scope, storage));
      setNotice("Giờ hoặc lượt thuê đã thay đổi. Bạn hãy kiểm tra lại.");
      return;
    }
    setBusy(true);
    try {
      const result = await saveLifeClock(
        scope,
        rest,
        clock.state === "saved" ? clock.clock.elapsedMinutes : null,
        storage,
        navigator.locks,
      );
      setSnapshot(inspect(scope, storage));
      if (result.state === "saved") {
        onClock();
        setNotice(
          `Bạn đã nghỉ qua đêm. Bây giờ là 08:00 ngày ${readLifeCalendar(result.clock).day}.`,
        );
      } else setNotice("Chưa lưu được giờ nghỉ. Bạn có thể thử lại.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label={
        mode === "lease" ? "Thuê căn hộ Đông Thành" : "Nghỉ tại căn hộ"
      }
    >
      <strong>
        {mode === "lease" ? "Thuê căn hộ Đông Thành" : "Nghỉ tại căn hộ"}
      </strong>
      <button type="button" disabled={busy} onClick={onClose}>
        Đóng
      </button>
      {mode === "lease" && (
        <p>
          {apartmentLease.nights} đêm giá {price} CNY trong game. Xem nhà miễn
          phí. Hệ thống không tự gia hạn.
        </p>
      )}
      {stay && <p>Lượt thuê có hiệu lực đến 12:00 ngày {stay.checkoutDay}.</p>}
      {offer && (
        <>
          <p>
            Ngày thuê: {offer.day}. Hết hạn lúc 12:00 ngày {offer.checkoutDay}.
          </p>
          {funds < offer.priceFen ? (
            <p>Ví Life không đủ {price} CNY để thuê căn hộ.</p>
          ) : (
            <button type="button" disabled={busy} onClick={() => void pay()}>
              Xác nhận thuê {apartmentLease.nights} đêm
            </button>
          )}
        </>
      )}
      {rest && (
        <button type="button" disabled={busy} onClick={() => void sleep()}>
          Nghỉ qua đêm ở căn hộ
        </button>
      )}
      {mode === "rest" && !stay && (
        <p>Bạn cần có lượt thuê căn hộ còn hiệu lực để nghỉ qua đêm tại đây.</p>
      )}
      {mode === "lease" && wallet.state === "empty" && (
        <p>Hãy mở ví Life trước khi thuê căn hộ.</p>
      )}
      {mode === "lease" && wallet.state !== "empty" && !stay && !offer && (
        <p>Chưa thể xác nhận giá thuê. Hãy kiểm tra lại dữ liệu Life.</p>
      )}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}

export type LifeLodgingPanelStatus =
  | {
      state:
        | "ready"
        | "missing-wallet"
        | "insufficient"
        | "busy"
        | "stale"
        | "unavailable"
        | "invalid"
        | "not-eligible";
    }
  | { state: "active"; checkoutDay: number }
  | { state: "completed"; day: number };

type Mode = "booking" | "rest";

export function LifeLodgingPanel({
  mode,
  status,
  onConfirm,
}: {
  mode: Mode;
  status: LifeLodgingPanelStatus;
  onConfirm: () => void;
}) {
  const booking = mode === "booking";
  const label = booking ? "Đặt phòng trong Life" : "Nghỉ qua đêm trong Life";
  const notices = {
    "missing-wallet": "Bạn chưa mở ví Life. Hãy mở ví trước khi đặt phòng.",
    insufficient: "Ví Life không đủ 5 CNY để đặt 1 đêm.",
    busy: booking ? "Đang lưu thông tin đặt phòng." : "Đang lưu giờ nghỉ.",
    stale: booking
      ? "Thông tin đặt phòng vừa thay đổi. Hãy mở lại bảng để kiểm tra."
      : "Giờ hoặc lượt đặt phòng vừa thay đổi. Hãy mở lại bảng để kiểm tra.",
    unavailable: "Không thể lưu dữ liệu Life trên thiết bị này lúc này.",
    invalid:
      "Không xác nhận được dữ liệu Life. Hệ thống không ghi đè dữ liệu cũ.",
    "not-eligible": booking
      ? "Không thể đặt phòng ở thời điểm hiện tại."
      : "Bạn cần có lượt đặt phòng còn hiệu lực để nghỉ qua đêm.",
  } as const;

  return (
    <section aria-label={label}>
      <h3>{booking ? "Đặt phòng khách sạn" : "Nghỉ qua đêm"}</h3>
      {booking ? (
        <p>
          1 đêm giá 5 CNY trong game. Phòng dùng được đến 12:00 ngày hôm sau.
          Bạn chỉ trả tiền khi xác nhận đặt phòng; hệ thống không tự gia hạn.
        </p>
      ) : (
        <p>
          Khi nghỉ qua đêm, đồng hồ Life sẽ chuyển đến 08:00 ngày hôm sau. Thao
          tác này không thu thêm tiền.
        </p>
      )}
      {status.state === "ready" ? (
        <button type="button" onClick={onConfirm}>
          {booking ? "Đặt 1 đêm" : "Nghỉ qua đêm"}
        </button>
      ) : status.state === "active" ? (
        <p role="status">
          Bạn có thể dùng phòng đã đặt đến 12:00 ngày {status.checkoutDay}.
        </p>
      ) : status.state === "completed" ? (
        <p role="status">
          Bạn đã nghỉ qua đêm. Bây giờ là 08:00 ngày {status.day} trong Life.
        </p>
      ) : (
        <p role="status">{notices[status.state]}</p>
      )}
    </section>
  );
}

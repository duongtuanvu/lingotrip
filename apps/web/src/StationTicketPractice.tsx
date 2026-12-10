import {
  stationTicketMachine,
  type StationTicketAction,
  type StationTicketState,
} from "./station-ticket.ts";
import "./map-action-preview.css";

export function StationTicketPractice({
  entity,
  state,
  onAction,
}: {
  entity: string;
  state: StationTicketState;
  onAction: (action: StationTicketAction) => void;
}) {
  const kiosk = entity === stationTicketMachine;
  const title = kiosk ? "Lấy vé tàu mẫu" : "Quét vé mẫu tại cổng";
  return (
    <details className="map-action-preview" data-station-ticket={entity} open>
      <summary>{title}</summary>
      <div className="map-action-body" role="region" aria-label={title}>
        <p>Vé chỉ dùng để thực hành trong game. Bạn không mất tiền.</p>
        <p role="status">
          {state === "validated"
            ? "Vé mẫu đã được xác nhận. Bạn có thể đến cửa tàu để lên toa."
            : state === "printed"
              ? "Bạn đã có 1 vé khứ hồi mẫu. Hãy quét vé tại cổng soát vé."
              : state === "selected" && kiosk
                ? "Bạn đã chọn 1 vé khứ hồi (往返车票). Hãy lấy vé từ khe trả vé."
                : kiosk
                  ? "Bạn có thể chọn 1 vé khứ hồi mẫu để thực hành."
                  : "Bạn chưa có vé mẫu. Hãy quay lại máy bán vé."}
        </p>
        {kiosk && state === "idle" && (
          <button
            type="button"
            className="primary"
            onClick={() => onAction("select")}
          >
            Chọn 1 vé khứ hồi
          </button>
        )}
        {kiosk && state === "selected" && (
          <>
            <button
              type="button"
              className="primary"
              onClick={() => onAction("print")}
            >
              Nhận vé từ khe trả vé
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => onAction("cancel")}
            >
              Hủy vé đang chọn
            </button>
          </>
        )}
        {!kiosk && state === "printed" && (
          <button
            type="button"
            className="primary"
            onClick={() => onAction("scan")}
          >
            Quét vé mẫu
          </button>
        )}
      </div>
    </details>
  );
}

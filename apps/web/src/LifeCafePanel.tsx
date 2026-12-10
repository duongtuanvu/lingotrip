import { lifeCafe } from "../../../packages/core/life-cafe-world.ts";
import {
  lifeCafeBill,
  lifeCafeMenu,
  isLifeCafeEveningDrink,
  lifeCafeScope,
  type LifeCafeBill,
  type LifeCafeDrinkId,
  type LifeCafeVisit,
  type LifeCafeVisitAction,
} from "./life-cafe-visit.ts";
import type { LifeCafeTarget } from "./life-cafe-visit-storage.ts";

type Props = {
  at: LifeCafeTarget;
  visit?: LifeCafeVisit;
  balanceFen?: number;
  pending?: boolean;
  notice?: string;
  eveningPreview?: boolean;
  eveningOpen?: boolean;
  onAction: (action: LifeCafeVisitAction) => void;
  onPay: (bill: LifeCafeBill) => void;
  onRestart: () => void;
  onClose: () => void;
};

const formatter = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
const cny = (amountFen: number) => `${formatter.format(amountFen / 100)} CNY`;
const menu = Object.keys(lifeCafeMenu) as LifeCafeDrinkId[];

export function LifeCafePanel({
  at,
  visit,
  balanceFen,
  pending = false,
  notice,
  eveningPreview = false,
  eveningOpen = false,
  onAction,
  onPay,
  onRestart,
  onClose,
}: Props) {
  const atBarista = at === lifeCafe.barista;
  const drink =
    visit && "drinkId" in visit ? lifeCafeMenu[visit.drinkId] : undefined;
  const bill = lifeCafeBill(lifeCafeScope, visit);
  const balance =
    typeof balanceFen === "number" &&
    Number.isSafeInteger(balanceFen) &&
    balanceFen >= 0
      ? balanceFen
      : undefined;
  const liquid = drink?.vi.toLocaleLowerCase("vi-VN");
  const button = (label: string, handler: () => void) => (
    <button type="button" disabled={pending} onClick={handler}>
      {label}
    </button>
  );

  return (
    <section
      className="life-walk-clock life-hotel-note"
      aria-label="Gọi đồ uống ở quán cà phê"
      aria-busy={pending}
    >
      <h2>
        {atBarista
          ? "Quầy gọi món"
          : at === lifeCafe.pickup
            ? "Quầy nhận đồ uống"
            : "Bàn uống nước"}
      </h2>
      {notice && <p role="status">{notice}</p>}
      {pending && <p role="status">Đang lưu thao tác…</p>}
      {!visit && !pending && !notice && (
        <p>
          {atBarista
            ? "Bắt đầu lượt gọi đồ uống tại quầy."
            : "Bạn hãy đến quầy gọi món trước khi qua đây."}
        </p>
      )}
      {visit?.phase === "menu" &&
        (atBarista ? (
          <div>
            {eveningPreview &&
              (eveningOpen ? (
                <p>
                  <strong>Đồ uống buổi tối</strong> · Không cồn
                </p>
              ) : (
                <p>
                  Thực đơn buổi tối mở từ 18:00 đến trước 21:00 theo giờ trong
                  game.
                </p>
              ))}
            <ul>
              {menu
                .filter(
                  (id) =>
                    !isLifeCafeEveningDrink(id) ||
                    (eveningPreview && eveningOpen),
                )
                .map((drinkId) => {
                  const item = lifeCafeMenu[drinkId];
                  return (
                    <li key={drinkId}>
                      <p>
                        <strong>{item.vi}</strong> · {cny(item.amountFen)}
                      </p>
                      <p>
                        <span lang="zh-Hans">{item.orderZh}</span>{" "}
                        <span lang="zh-Latn">({item.orderPinyin})</span>
                        <br />
                        {item.orderVi}
                      </p>
                      {button(`Gọi ${item.vi.toLocaleLowerCase("vi-VN")}`, () =>
                        onAction({ type: "order", drinkId }),
                      )}
                    </li>
                  );
                })}
            </ul>
            {eveningPreview &&
              eveningOpen &&
              button("Chưa gọi đồ uống", onClose)}
          </div>
        ) : (
          <p>Bạn hãy đến quầy gọi món để chọn đồ uống.</p>
        ))}
      {visit?.phase === "ordered" && (
        <>
          <p>Bạn đã gọi {liquid}.</p>
          {at === lifeCafe.pickup ? (
            button("Nhận đồ uống", () => onAction({ type: "pickup" }))
          ) : (
            <p>Bạn hãy đến quầy nhận đồ uống để lấy ly của mình.</p>
          )}
        </>
      )}
      {visit?.phase === "picked-up" && (
        <>
          <p>Bạn đã nhận {liquid}.</p>
          {at === lifeCafe.table ? (
            button("Uống tại bàn", () => onAction({ type: "drink" }))
          ) : (
            <p>Bạn hãy mang ly đồ uống đến bàn.</p>
          )}
        </>
      )}
      {visit?.phase === "drunk" && (
        <>
          <p>Bạn đã uống hết ly của mình.</p>
          {atBarista ? (
            <>
              <p>
                <span lang="zh-Hans">请买单。</span>{" "}
                <span lang="zh-Latn">(Qǐng mǎidān.)</span>
                <br />
                Vui lòng tính tiền giúp tôi.
              </p>
              {button("Xin tính tiền", () =>
                onAction({ type: "request-bill" }),
              )}
            </>
          ) : (
            <p>Bạn hãy quay lại quầy gọi món để xin hóa đơn.</p>
          )}
        </>
      )}
      {visit?.phase === "bill" &&
        (atBarista && bill ? (
          <>
            <p>
              Tổng hóa đơn: <strong>{cny(bill.amountFen)}</strong>.
            </p>
            {balance === undefined ? (
              <p role="status">Bạn cần mở ví Life trước khi thanh toán.</p>
            ) : (
              <p>Ví Life: {cny(balance)}.</p>
            )}
            {balance !== undefined && balance < bill.amountFen && (
              <p role="status">
                Số dư trong ví Life không đủ để thanh toán hóa đơn này.
              </p>
            )}
            <button
              type="button"
              disabled={
                pending || balance === undefined || balance < bill.amountFen
              }
              onClick={() => onPay(bill)}
            >
              Thanh toán {cny(bill.amountFen)}
            </button>
          </>
        ) : (
          <p>Bạn hãy quay lại quầy gọi món để thanh toán bằng ví Life.</p>
        ))}
      {visit?.phase === "paid" && bill && (
        <>
          <p role="status">Đã thanh toán: {cny(bill.amountFen)}.</p>
          {balance !== undefined && <p>Ví Life: {cny(balance)}.</p>}
          {atBarista && button("Bắt đầu lượt mới", onRestart)}
        </>
      )}
      <button type="button" onClick={onClose}>
        Đóng
      </button>
    </section>
  );
}

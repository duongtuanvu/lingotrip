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
import { lifeBistro } from "../../../packages/core/life-bistro-world.ts";
import {
  lifeBistroBill,
  lifeBistroMenu,
  lifeBistroScope,
  type LifeBistroDrinkId,
} from "./life-bistro-visit.ts";
import type { LifeBistroTarget } from "./life-bistro-visit-storage.ts";
import type {
  LifeRefreshmentVisit,
  LifeRefreshmentVisitAction,
} from "./life-refreshment-rules.ts";
import type { LifeCafeTarget } from "./life-cafe-visit-storage.ts";

type CommonProps<I extends string> = {
  visit?: LifeRefreshmentVisit<I>;
  balanceFen?: number;
  pending?: boolean;
  notice?: string;
  onAction: (action: LifeRefreshmentVisitAction<I>) => void;
  onPay: (bill: LifeCafeBill) => void;
  onRestart: () => void;
  onClose: () => void;
};

const formatter = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
const cny = (amountFen: number) => `${formatter.format(amountFen / 100)} CNY`;
const menu = Object.keys(lifeCafeMenu) as LifeCafeDrinkId[];

export function LifeCafePanel({
  at,
  eveningPreview = false,
  eveningOpen = false,
  ...props
}: CommonProps<LifeCafeDrinkId> & {
  at: LifeCafeTarget;
  eveningPreview?: boolean;
  eveningOpen?: boolean;
  onAction: (action: LifeCafeVisitAction) => void;
  visit?: LifeCafeVisit;
}) {
  return (
    <RefreshmentPanel
      {...props}
      at={at}
      host={lifeCafe.barista}
      pickup={lifeCafe.pickup}
      table={lifeCafe.table}
      heading="Gọi đồ uống ở quán cà phê"
      catalog={lifeCafeMenu}
      ids={menu.filter(
        (id) => !isLifeCafeEveningDrink(id) || (eveningPreview && eveningOpen),
      )}
      bill={lifeCafeBill(lifeCafeScope, props.visit)}
      menuNotice={
        eveningPreview ? (
          eveningOpen ? (
            <>
              <strong>Đồ uống buổi tối</strong> · Không cồn
            </>
          ) : (
            "Thực đơn buổi tối mở từ 18:00 đến trước 21:00 theo giờ trong game."
          )
        ) : undefined
      }
      decline={eveningPreview && eveningOpen ? "Chưa gọi đồ uống" : undefined}
    />
  );
}

export function LifeBistroPanel({
  at,
  open,
  ...props
}: CommonProps<LifeBistroDrinkId> & {
  at: LifeBistroTarget;
  open: boolean;
}) {
  return (
    <RefreshmentPanel
      {...props}
      at={at}
      host={lifeBistro.host}
      pickup={lifeBistro.tray}
      table={lifeBistro.table}
      heading="Gọi đồ uống ở quán Đông Ngõ"
      catalog={lifeBistroMenu}
      ids={open ? (Object.keys(lifeBistroMenu) as LifeBistroDrinkId[]) : []}
      bill={lifeBistroBill(lifeBistroScope, props.visit)}
      menuNotice={
        open
          ? "Đồ uống không cồn tại quán Đông Ngõ."
          : "Quán nhận đơn mới từ 18:00 đến trước 22:00 theo giờ trong game."
      }
      decline="Không gọi đồ uống"
    />
  );
}

type DrinkCopy =
  | (typeof lifeCafeMenu)[LifeCafeDrinkId]
  | (typeof lifeBistroMenu)[LifeBistroDrinkId];

function RefreshmentPanel<I extends string>({
  at,
  host,
  pickup,
  table,
  heading,
  catalog,
  ids,
  bill,
  menuNotice,
  decline,
  visit,
  balanceFen,
  pending = false,
  notice,
  onAction,
  onPay,
  onRestart,
  onClose,
}: CommonProps<I> & {
  at: string;
  host: string;
  pickup: string;
  table: string;
  heading: string;
  catalog: Record<I, DrinkCopy>;
  ids: readonly I[];
  bill?: LifeCafeBill;
  menuNotice?: React.ReactNode;
  decline?: string;
}) {
  const atBarista = at === host;
  const drink =
    visit && "drinkId" in visit ? catalog[visit.drinkId] : undefined;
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
      aria-label={heading}
      aria-busy={pending}
    >
      <h2>
        {atBarista
          ? "Quầy gọi món"
          : at === pickup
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
            {menuNotice && <p>{menuNotice}</p>}
            {ids.length > 0 && (
              <ul>
                {ids.map((drinkId) => {
                  const item = catalog[drinkId];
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
            )}
            {decline && button(decline, onClose)}
          </div>
        ) : (
          <p>Bạn hãy đến quầy gọi món để chọn đồ uống.</p>
        ))}
      {visit?.phase === "ordered" && (
        <>
          <p>Bạn đã gọi {liquid}.</p>
          {at === pickup ? (
            button("Nhận đồ uống", () => onAction({ type: "pickup" }))
          ) : (
            <p>Bạn hãy đến quầy nhận đồ uống để lấy ly của mình.</p>
          )}
        </>
      )}
      {visit?.phase === "picked-up" && (
        <>
          <p>Bạn đã nhận {liquid}.</p>
          {at === table ? (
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

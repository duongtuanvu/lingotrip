import { useEffect, useRef, useState } from "react";
import type { LifeDestination } from "../../../packages/core/life-character.ts";
import {
  loadLifeWallet,
  writeLifeWallet,
  type LifeWalletRead,
} from "./life-wallet-storage.ts";

const storage = {
  getItem: (key: string) => window.localStorage.getItem(key),
  setItem: (key: string, value: string) =>
    window.localStorage.setItem(key, value),
};

const formatCny = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "CNY",
  currencyDisplay: "code",
});
const amount = (fen: number) => formatCny.format(fen / 100);
const recentCount = 5;

function ledgerLabel(id: string, delta: number) {
  if (id.startsWith("life-wage-")) return "Tiền công";
  if (id.startsWith("life-expense-apartment-lease-")) return "Tiền thuê căn hộ";
  if (id.startsWith("life-expense-")) return "Chi tiêu";
  return delta > 0 ? "Khoản thu" : "Khoản chi";
}

type Props = {
  destination: LifeDestination;
  world: string;
  ready: boolean;
  /** Increment after a successful same-tab transaction elsewhere. */
  refreshToken?: number;
};

export function LifeWalletPanel({
  destination,
  world,
  ready,
  refreshToken,
}: Props) {
  const scope = { destination, world };
  const [record, setRecord] = useState<LifeWalletRead>(() =>
    loadLifeWallet(scope, storage),
  );
  const [opening, setOpening] = useState(false);
  const [notice, setNotice] = useState("");
  const pending = useRef(false);
  const locks = typeof navigator === "undefined" ? undefined : navigator.locks;

  useEffect(() => {
    const refresh = () =>
      setRecord(loadLifeWallet({ destination, world }, storage));
    const sync = (event: StorageEvent) => {
      if (event.key === null || event.key.startsWith("lingotrip:life:wallet:"))
        refresh();
    };
    refresh();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [destination, world, refreshToken]);

  async function openWallet() {
    if (!ready || !locks || pending.current || record.state !== "empty") return;
    pending.current = true;
    setOpening(true);
    setNotice("");
    try {
      const result = await writeLifeWallet(
        scope,
        { kind: "initialize" },
        storage,
        locks,
      );
      if (result.state === "changed") {
        setRecord(loadLifeWallet(scope, storage));
      } else if (
        result.state === "unavailable" ||
        result.state === "rejected"
      ) {
        setNotice("Không mở được ví Life. Ví chưa thay đổi.");
      } else {
        setRecord(result);
      }
    } finally {
      pending.current = false;
      setOpening(false);
    }
  }

  if (record.state === "unsupported") return null;

  const problem =
    record.state === "invalid"
      ? "Không đọc được ví Life đã lưu. Dữ liệu cũ được giữ nguyên."
      : record.state === "unavailable" || (!locks && record.state === "empty")
        ? "Trình duyệt không thể lưu ví Life trên thiết bị này."
        : "";

  const wallet = record.state === "saved" ? record.inventory.wallet : [];
  let income = 0;
  let expense = 0;
  for (const { deltaFen } of wallet) {
    if (deltaFen > 0) income += deltaFen;
    else expense -= deltaFen;
  }

  return (
    <section className="life-wallet-panel life-walk-clock" aria-label="Ví Life">
      <strong>Ví Life</strong>
      {record.state === "empty" && (
        <button
          type="button"
          disabled={!ready || !locks || opening}
          onClick={() => void openWallet()}
        >
          Mở ví Life
        </button>
      )}
      {record.state === "saved" && (
        <>
          <output aria-label="Số dư ví Life">
            {amount(record.inventory.fen)}
          </output>
          <details>
            <summary>Lịch sử thu chi</summary>
            <dl>
              <dt>Tổng thu</dt>
              <dd>{amount(income)}</dd>
              <dt>Tổng chi</dt>
              <dd>{amount(expense)}</dd>
            </dl>
            {wallet.length === 0 ? (
              <p>Ví Life chưa có giao dịch.</p>
            ) : (
              <>
                <p>Giao dịch gần đây</p>
                <ol>
                  {wallet
                    .slice(-recentCount)
                    .reverse()
                    .map((entry) => (
                      <li key={entry.id}>
                        {ledgerLabel(entry.id, entry.deltaFen)}:{" "}
                        {entry.deltaFen > 0 ? "+" : "−"}
                        {amount(Math.abs(entry.deltaFen))}
                      </li>
                    ))}
                </ol>
              </>
            )}
          </details>
        </>
      )}
      {(problem || notice) && <p role="status">{problem || notice}</p>}
    </section>
  );
}

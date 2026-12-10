import { useEffect, useRef, useState } from "react";
import type { LifeDestination } from "../../../packages/core/life-character.ts";
import {
  isLifeSavingsTransfer,
  lifeSavingsJournalKind,
  readLifeSavings,
  quoteLifeSavings,
  type LifeSavingsAction,
  type LifeSavingsQuote,
} from "../../../packages/core/life-savings.ts";
import { loadLifeClock, lifeClockStorageKey } from "./life-clock-storage.ts";
import {
  loadLifeWallet,
  writeLifeWallet,
  writeLifeSavings,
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
  const kind = lifeSavingsJournalKind(id);
  if (kind === "deposit") return "Chuyển vào khoản để dành";
  if (kind === "return") return "Trả khoản để dành về ví";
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
  savingsPreview?: boolean;
  clockRevision?: number;
  getSavingsScene?: () => { world: string; sceneEpoch: number } | undefined;
  onSavingsWrite?: () => void;
};

export function LifeWalletPanel({
  destination,
  world,
  ready,
  refreshToken,
  savingsPreview = false,
  clockRevision,
  getSavingsScene,
  onSavingsWrite,
}: Props) {
  const scope = { destination, world };
  const [record, setRecord] = useState<LifeWalletRead>(() =>
    loadLifeWallet(scope, storage),
  );
  const [opening, setOpening] = useState(false);
  const [notice, setNotice] = useState("");
  const pending = useRef(false);
  const walletSurface = useRef<HTMLElement>(null);
  const walletLoaded = useRef(false);
  const [savingsBusy, setSavingsBusy] = useState(false);
  const [savingsNotice, setSavingsNotice] = useState("");
  const [savingsIntent, setSavingsIntent] = useState<{
    quote: LifeSavingsQuote;
    sceneEpoch: number;
    world: string;
  }>();
  const [, refreshClock] = useState(0);
  const clockStorage = savingsPreview ? lifeClockStorageKey(scope) : undefined;
  useEffect(() => {
    if (!clockStorage) return;
    const syncClock = (event: StorageEvent) => {
      if (event.key === null || event.key === clockStorage)
        refreshClock((n) => n + 1);
    };
    window.addEventListener("storage", syncClock);
    return () => window.removeEventListener("storage", syncClock);
  }, [clockStorage, clockRevision]);
  useEffect(() => {
    setSavingsIntent(undefined);
    setSavingsNotice("");
  }, [world, savingsPreview]);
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

  const time =
    savingsPreview && destination === "china"
      ? loadLifeClock(scope, storage)
      : undefined;
  const savings =
    record.state === "saved" && time?.state === "saved"
      ? readLifeSavings(record.inventory, time.clock)
      : undefined;
  walletLoaded.current = record.state === "saved";

  function prepareSavings(action: LifeSavingsAction) {
    if (
      !ready ||
      pending.current ||
      record.state !== "saved" ||
      time?.state !== "saved" ||
      !locks ||
      destination !== "china" ||
      !savingsPreview
    )
      return;
    const live = getSavingsScene?.();
    if (!live || live.world !== world) {
      setSavingsNotice("Hãy để nhân vật đứng yên rồi thử lại.");
      return;
    }
    const result = quoteLifeSavings(record.inventory, time.clock, action);
    if (!result.ok) {
      setSavingsNotice(
        result.reason === "insufficient-funds"
          ? "Ví Life chưa đủ 5 CNY để dành."
          : result.reason === "capacity"
            ? "Sổ Ví Life gần đầy. Ví giữ chỗ để trả các khoản đã để dành."
            : "Không thể thực hiện khoản để dành này.",
      );
      return;
    }
    setSavingsNotice("");
    setSavingsIntent({
      quote: result.quote,
      sceneEpoch: live.sceneEpoch,
      world,
    });
  }

  async function confirmSavings() {
    const selected = savingsIntent;
    if (
      !selected ||
      selected.world !== world ||
      !ready ||
      pending.current ||
      !locks ||
      !savingsPreview ||
      destination !== "china" ||
      record.state !== "saved"
    )
      return;
    pending.current = true;
    setSavingsBusy(true);
    const writeScope = {
      mode: "life",
      destination: "china",
      world,
      preview: true,
    } as const;
    try {
      const result = await writeLifeSavings(
        writeScope,
        {
          quote: selected.quote,
          sceneEpoch: selected.sceneEpoch,
          getPresence: () => {
            const live = getSavingsScene?.();
            const el = walletSurface.current;
            if (
              !live ||
              live.world !== selected.world ||
              live.sceneEpoch !== selected.sceneEpoch ||
              !el?.isConnected ||
              !walletLoaded.current ||
              document.hidden ||
              !el.getClientRects().length
            )
              return;
            return {
              ...writeScope,
              active: true,
              visible: true,
              walletOpen: true,
              navigating: false,
              sceneEpoch: live.sceneEpoch,
            };
          },
        },
        storage,
        locks,
      );
      setSavingsIntent(undefined);
      if (result.state === "saved") {
        setRecord(result);
        onSavingsWrite?.();
        setSavingsNotice(
          selected.quote.type === "deposit"
            ? "Đã để dành 5 CNY."
            : "Đã trả 5 CNY về ví.",
        );
      } else {
        setRecord(loadLifeWallet(scope, storage));
        setSavingsNotice(
          result.state === "rejected" && result.reason === "capacity"
            ? "Sổ Ví Life gần đầy. Khoản này chưa ghi để giữ chỗ trả lại tiền tiết kiệm."
            : "Khoản này chưa được ghi. Hãy kiểm tra số dư và tuần trong game rồi thử lại.",
        );
      }
    } finally {
      pending.current = false;
      setSavingsBusy(false);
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
  for (const entry of wallet) {
    if (isLifeSavingsTransfer(entry)) continue;
    const { deltaFen } = entry;
    if (deltaFen > 0) income += deltaFen;
    else expense -= deltaFen;
  }

  return (
    <section
      className="life-wallet-panel life-walk-clock"
      aria-label="Ví Life"
      ref={walletSurface}
    >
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
          {savingsPreview && savings?.state === "ready" && (
            <section
              className="life-wallet-savings"
              aria-label="Tiết kiệm trong Ví Life"
            >
              <fieldset aria-label="Tiết kiệm mô phỏng">
                <legend>Tiết kiệm theo tuần</legend>
                <p>
                  Tuần {savings.week}. Bạn tự chọn có để dành hay không. Đây
                  không phải tiền thật.
                </p>
                <p>
                  Số dư có thể chi:{" "}
                  <output aria-label="Số dư có thể chi">
                    {amount(savings.spendableFen)}
                  </output>
                </p>
                <p>
                  Tiền đã để dành:{" "}
                  <output aria-label="Tiền đã để dành">
                    {amount(savings.savingsFen)}
                  </output>
                </p>
                {savings.depositedThisWeek ? (
                  <p>Tuần này bạn đã thực hiện một khoản để dành.</p>
                ) : (
                  <button
                    type="button"
                    disabled={
                      !ready ||
                      !locks ||
                      savingsBusy ||
                      savings.spendableFen < 500
                    }
                    onClick={() => prepareSavings({ type: "deposit" })}
                  >
                    Để dành 5 CNY
                  </button>
                )}
                {!savings.depositedThisWeek && savings.spendableFen < 500 && (
                  <p>Ví chưa đủ 5 CNY để dành.</p>
                )}
                {savings.openWeeks.length > 0 && (
                  <ul>
                    {savings.openWeeks.map((week) => (
                      <li key={week}>
                        Tuần {week}:{" "}
                        <button
                          type="button"
                          disabled={!ready || !locks || savingsBusy}
                          onClick={() =>
                            prepareSavings({ type: "return", originWeek: week })
                          }
                        >
                          Trả lại 5 CNY
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {savingsIntent && (
                  <div role="group" aria-label="Xác nhận khoản tiết kiệm">
                    <p>
                      {savingsIntent.quote.type === "deposit"
                        ? "Chuyển 5 CNY từ số dư có thể chi sang khoản để dành?"
                        : `Chuyển khoản để dành của tuần ${savingsIntent.quote.originWeek} về số dư có thể chi?`}
                    </p>
                    <button
                      type="button"
                      disabled={savingsBusy}
                      onClick={() => void confirmSavings()}
                    >
                      {savingsIntent.quote.type === "deposit"
                        ? "Xác nhận để dành"
                        : "Xác nhận trả về ví"}
                    </button>{" "}
                    <button
                      type="button"
                      disabled={savingsBusy}
                      onClick={() => setSavingsIntent(undefined)}
                    >
                      Hủy
                    </button>
                  </div>
                )}
                {savingsNotice && <p role="status">{savingsNotice}</p>}
              </fieldset>
            </section>
          )}
          {savingsPreview && savings?.state === "invalid" && (
            <p>Chưa đọc được khoản để dành. Dữ liệu ví được giữ nguyên.</p>
          )}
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

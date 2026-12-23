import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { experiences } from "../../../packages/core/experiences.ts";
import { inspectInventory } from "../../../packages/core/inventory.ts";
import {
  lifeDestinations,
  type LifeDestination,
} from "../../../packages/core/life-character.ts";
import { loadLifeWallet, type LifeWalletRead } from "./life-wallet-storage.ts";
import { useReleasedLanguage } from "./released-language.ts";
import "./life-hud-tools.css";
import { WorldRankMenu } from "./WorldRankMenu.tsx";

const titles = {
  bag: "Túi đồ",
  journal: "Nhật ký",
  vocab: "Từ vựng",
  wallet: "Ví Life",
  menu: "Menu",
} as const;
export type LifeHudTool = keyof typeof titles;

const reader = {
  getItem: (key: string) => window.localStorage.getItem(key),
  setItem: () => {
    throw new Error("Life HUD is read-only");
  },
};
const formatCny = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "CNY",
  currencyDisplay: "code",
});
const amount = (fen: number) => formatCny.format(fen / 100);

type WorldProps = {
  destination: LifeDestination;
  worldId: string;
};

function BagOrWallet({
  destination,
  worldId,
  refreshToken,
  kind,
}: WorldProps & {
  refreshToken?: number;
  kind: "bag" | "wallet";
}) {
  const [record, setRecord] = useState<LifeWalletRead>(() =>
    loadLifeWallet({ destination, world: worldId }, reader),
  );
  useEffect(() => {
    const read = () =>
      setRecord(loadLifeWallet({ destination, world: worldId }, reader));
    const sync = (event: StorageEvent) => {
      if (event.key === null || event.key === "lingotrip:life:wallet:v1:china")
        read();
    };
    read();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [destination, refreshToken, worldId]);

  if (record.state !== "saved") {
    const message =
      record.state === "unsupported"
        ? "Khu vực này chưa có túi đồ và ví Life riêng."
        : record.state === "empty"
          ? kind === "bag"
            ? "Bạn chưa có vật phẩm nào trong túi đồ Life."
            : "Bạn chưa mở ví Life. Bạn có thể mở ví ở bảng Ví Life trong trò chơi."
          : "Không đọc được dữ liệu Life trên thiết bị. Dữ liệu không bị thay đổi.";
    return <p>{message}</p>;
  }

  if (kind === "wallet") {
    const recent = record.inventory.wallet.slice(-5).reverse();
    return (
      <>
        <p>
          Số dư trong game: <strong>{amount(record.inventory.fen)}</strong>
        </p>
        {recent.length === 0 ? (
          <p>Ví Life chưa có giao dịch.</p>
        ) : (
          <>
            <h3>Giao dịch gần đây</h3>
            <ul role="list" className="life-hud-tool-list">
              {recent.map(({ id, deltaFen }) => (
                <li key={id}>
                  <span>
                    {deltaFen > 0 ? "Tiền vào ví" : "Tiền ra khỏi ví"}
                  </span>
                  <strong>
                    {deltaFen > 0 ? "+" : "−"}
                    {amount(Math.abs(deltaFen))}
                  </strong>
                </li>
              ))}
            </ul>
          </>
        )}
      </>
    );
  }

  const items = inspectInventory(record.inventory);
  return items.length ? (
    <ul role="list" className="life-hud-tool-list">
      {items.map(({ line, definition }) => (
        <li key={line.kind === "stack" ? line.item : line.instanceId}>
          <span>{definition.label}</span>
          <strong>×{line.kind === "stack" ? line.count : 1}</strong>
        </li>
      ))}
    </ul>
  ) : (
    <p>Bạn chưa có vật phẩm nào trong túi đồ Life.</p>
  );
}

function WorldVocabulary({ destination, worldId }: WorldProps) {
  const locale = experiences[lifeDestinations[destination].experience].locale;
  const language = useReleasedLanguage(locale, worldId, "life-hud");
  const words = [...language.words.values()];
  if (language.state === "loading")
    return <p role="status">Đang mở từ vựng của khu vực này…</p>;
  if (language.state === "unavailable")
    return <p>Chưa tải được từ vựng. Bạn có thể thử lại khi có mạng.</p>;
  return words.length ? (
    <ul role="list" className="life-hud-word-list">
      {words.map((word) => (
        <li key={word.id}>
          <strong lang={word.locale}>{word.zh}</strong>
          {word.pinyin && <small>{word.pinyin}</small>}
          <span>{word.vi}</span>
        </li>
      ))}
    </ul>
  ) : (
    <p>Chưa có từ vựng để hiển thị cho khu vực này.</p>
  );
}

export function LifeHudTools({
  destination,
  worldId,
  refreshToken,
  kind,
  onClose,
  children,
}: WorldProps & {
  refreshToken?: number;
  kind: LifeHudTool;
  onClose: () => void;
  children?: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const title = useId();

  useLayoutEffect(() => {
    const panel = dialog.current;
    if (!panel || panel.open) return;
    panel.showModal();
    close.current?.focus({ preventScroll: true });
  }, []);

  return (
    <dialog
      ref={dialog}
      className="life-hud-tools"
      aria-labelledby={title}
      onClose={(event) => {
        // React also delivers close events from nested native dialogs (e.g.
        // the life plan). Closing a child must return to this tools panel.
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        // Prevent gameplay movement while using the panel; do not suppress
        // native dialog Escape or the default scroll behavior.
        event.stopPropagation();
      }}
    >
      <header className="life-hud-tools-header">
        <h2 id={title}>{titles[kind]}</h2>
        <button
          type="button"
          ref={close}
          onClick={() => dialog.current?.close()}
        >
          Đóng
        </button>
      </header>
      <div className="life-hud-tools-content">
        {kind === "bag" || kind === "wallet" ? (
          <BagOrWallet
            key={destination + "/" + worldId}
            destination={destination}
            worldId={worldId}
            refreshToken={refreshToken}
            kind={kind}
          />
        ) : kind === "vocab" ? (
          <WorldVocabulary destination={destination} worldId={worldId} />
        ) : null}
        {kind === "menu" && <WorldRankMenu />}
        {children}
      </div>
    </dialog>
  );
}

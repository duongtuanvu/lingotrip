import { useEffect, useId, useState } from "react";
import {
  getWorldBoard,
  signedInForRank,
  type Standing,
} from "./world-rank-client.ts";
import "./world-rank-menu.css";
export function WorldRankMenu() {
  const scopedId = useId();
  const [available, setAvailable] = useState(false),
    [open, setOpen] = useState(false),
    [period, setPeriod] = useState<"week" | "all">("week"),
    [retry, setRetry] = useState(0),
    [board, setBoard] = useState<{
      rows: Standing[];
      own: Standing | null;
    } | null>(null),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    let live: AbortController | undefined;
    const refreshIdentity = () => {
      live?.abort();
      const c = new AbortController();
      live = c;
      setBoard(null);
      setOpen(false);
      setAvailable(false);
      signedInForRank(c.signal)
        .then((ok) => {
          if (!c.signal.aborted) setAvailable(ok);
        })
        .catch(() => {});
    };
    refreshIdentity();
    window.addEventListener("lingotrip:account-changed", refreshIdentity);
    return () => {
      live?.abort();
      window.removeEventListener("lingotrip:account-changed", refreshIdentity);
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    const c = new AbortController();
    setBoard(null);
    setFailed(false);
    getWorldBoard(period, c.signal)
      .then((b) => {
        if (!c.signal.aborted) setBoard(b);
      })
      .catch(() => {
        if (!c.signal.aborted) setFailed(true);
      });
    return () => c.abort();
  }, [open, period, retry]);
  if (!available) return null;
  return (
    <section
      className="life-game-hud-menu world-rank-menu"
      aria-label="Xếp hạng Virtual World"
    >
      <button
        type="button"
        aria-controls={scopedId}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        Bảng xếp hạng <span aria-hidden="true">{open ? "⌃" : "⌄"}</span>
      </button>
      {open && (
        <div id={scopedId} className="world-rank-panel">
          <div role="group" aria-label="Kỳ xếp hạng">
            <button
              type="button"
              aria-pressed={period === "week"}
              onClick={() => setPeriod("week")}
            >
              Tuần này
            </button>
            <button
              type="button"
              aria-pressed={period === "all"}
              onClick={() => setPeriod("all")}
            >
              Toàn thời gian
            </button>
          </div>
          {failed ? (
            <p role="status">
              Chưa tải được bảng hạng.{" "}
              <button type="button" onClick={() => setRetry((n) => n + 1)}>
                Thử lại
              </button>
            </p>
          ) : !board ? (
            <p role="status">Đang tải…</p>
          ) : (
            <>
              <p>
                <strong>
                  {board.own
                    ? "Bạn: hạng " +
                      board.own.position +
                      " · " +
                      board.own.xp +
                      " XP"
                    : "Bạn chưa có XP trong kỳ này."}
                </strong>
              </p>
              {board.rows.length > 0 ? (
                <ul
                  className="life-hud-tool-list"
                  aria-label="Thứ hạng người chơi"
                >
                  {board.rows.map((r) => (
                    <li key={r.alias}>
                      <span>
                        {r.position}.{" "}
                        {board.own?.alias === r.alias ? "Bạn" : r.alias}
                      </span>{" "}
                      <strong>{r.xp} XP</strong>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Chưa có người chơi ghi điểm.</p>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}

import { useEffect, useRef, useState } from "react";
import type {
  OfficeShiftAction,
  OfficeShiftStage,
} from "../../../packages/core/life-office-shift.ts";
import {
  signedInForRank,
  readOfficeRank,
  recordOfficeRank,
  startOfficeRank,
  type OfficeRankRun,
} from "./world-rank-client.ts";

// Server state is never written to a Life save. Fetch the current checkpoint after walking/reloading;
// an old completed local save never becomes a completion claim. Only a new visible player choice is sent.
export function useOfficeRank() {
  const active = useRef<AbortController | null>(null);
  const auth = useRef<Promise<boolean> | null>(null);
  const run = useRef<OfficeRankRun | null>(null);
  const [view, setView] = useState<OfficeRankRun | null>(null),
    [signed, setSigned] = useState(false),
    [note, setNote] = useState("");
  function remember(r: OfficeRankRun | null) {
    run.current = r;
    setView(r);
  }
  useEffect(() => {
    const c = new AbortController();
    active.current = c;
    auth.current = (async () => {
      if (!(await signedInForRank(c.signal))) return false;
      const r = await readOfficeRank(c.signal);
      if (c.signal.aborted) return false;
      remember(r);
      setSigned(true);
      return true;
    })().catch(() => false);
    return () => {
      c.abort();
      run.current = null;
    };
  }, []);
  async function submit(stage: OfficeShiftStage, action: OfficeShiftAction) {
    const c = active.current;
    if (!c || !(await auth.current) || c.signal.aborted) return;
    try {
      if (!navigator.onLine) throw Error("Offline");
      let r = run.current;
      if (action.type === "receive" && (!r || r.stage === "available"))
        r = await startOfficeRank(action.at, c.signal);
      if (!r || r.stage !== stage) {
        if (r?.stage !== "completed")
          setNote(
            "Bước này chưa được ghi vào ca xếp hạng. Tiến độ Life vẫn được lưu riêng.",
          );
        return;
      }
      const next = await recordOfficeRank(r.nonce, action, c.signal);
      if (c.signal.aborted) return;
      remember(next);
      setNote(
        next.awardedXp
          ? "+40 XP xếp hạng"
          : next.stage === "completed"
            ? "Ca này đã được ghi điểm trước đó."
            : "",
      );
      return next;
    } catch {
      if (c.signal.aborted) return;
      try {
        if (navigator.onLine) remember(await readOfficeRank(c.signal));
      } catch {
        /* local mode */
      }
      if (!c.signal.aborted)
        setNote(
          "Chưa xác nhận được bước xếp hạng. Bạn vẫn có thể tiếp tục chơi.",
        );
    }
  }
  return { signed, view, note, submit };
}

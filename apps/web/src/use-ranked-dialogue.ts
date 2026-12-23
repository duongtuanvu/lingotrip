import { useEffect, useRef, useState } from "react";
import type { Conversation } from "../../../packages/language/conversation.ts";
import {
  answerRank,
  beginRank,
  RankRequestError,
  signedInForRank,
  type RankRun,
  type RankStop,
} from "./world-rank-client.ts";

// In-memory, per mounted conversation. A lost connection never queues answers or estimates XP.
export function useRankedDialogue(
  scenario: Conversation,
  stop?: RankStop,
  onVerifiedStart?: () => void,
) {
  const run = useRef<RankRun | null>(null);
  const life = useRef<AbortController | null>(null);
  const session = useRef<Promise<boolean> | null>(null);
  const lock = useRef(false);
  const [busy, setBusy] = useState(false),
    [note, setNote] = useState("");
  useEffect(() => {
    const current = new AbortController();
    life.current = current;
    lock.current = false;
    if (stop)
      session.current = signedInForRank(current.signal).catch(() => false);
    return () => {
      current.abort();
      run.current = null;
      session.current = null;
    };
  }, [scenario.id, stop?.world, stop?.npc]);
  const fail = (e: unknown) => {
    run.current = null;
    setNote(
      e instanceof RankRequestError && e.status === 401
        ? "Phiên đăng nhập đã hết. Bạn vẫn có thể luyện tập."
        : e instanceof RankRequestError && e.status === 409
          ? "Lượt xếp hạng đã hết hạn hoặc thay đổi ở tab khác. Bạn vẫn có thể luyện tập."
          : "Không xác nhận được điểm. Bạn vẫn có thể luyện tập.",
    );
  };
  function valid(r: RankRun) {
    const node = scenario.nodes[r.node];
    if (!node || r.scenario !== scenario.id) return false;
    return "choices" in node
      ? r.state === "active" &&
          !!r.choices?.length &&
          r.choices.every(({ id }) => node.choices.some((c) => c.id === id))
      : r.state === node.outcome;
  }
  async function start(next: (node: string) => void) {
    if (lock.current) return;
    const c = life.current;
    if (!stop || !c) {
      next(scenario.start);
      return;
    }
    lock.current = true;
    setBusy(true);
    setNote("");
    run.current = null;
    try {
      if (
        navigator.onLine &&
        (await (session.current ?? signedInForRank(c.signal)))
      ) {
        const r = await beginRank(stop, c.signal);
        if (!valid(r) || r.state !== "active")
          throw Error("Incompatible conversation");
        if (!c.signal.aborted) {
          run.current = r;
          onVerifiedStart?.();
          if (r.node !== scenario.start)
            setNote(
              "Bạn đã bắt đầu hội thoại này. Lượt đã ghi điểm sẽ không được tính lại.",
            );
          next(scenario.start);
        }
        return;
      }
      if (!c.signal.aborted) next(scenario.start);
    } catch (e) {
      if (!c.signal.aborted) {
        fail(e);
        next(scenario.start);
      }
    } finally {
      if (!c.signal.aborted) {
        lock.current = false;
        setBusy(false);
      }
    }
  }
  async function choose(
    node: string,
    choice: string,
    expectedNext: string,
    advance: () => void,
  ) {
    if (lock.current) return;
    const pending = run.current,
      c = life.current;
    if (!pending || !c) {
      advance();
      return;
    }
    // Always let the player play the full local role-play (needed for e.g. a hotel wage).
    // An older server run may already be at the following question. Only submit a live
    // choice when the visible local node and the issued server node coincide.
    if (pending.node !== node) {
      advance();
      return;
    }
    if (!pending.choices?.some((x) => x.id === choice)) return;
    lock.current = true;
    setBusy(true);
    try {
      if (!navigator.onLine) throw Error("Offline");
      const r = await answerRank(pending, choice, c.signal);
      if (
        !valid(r) ||
        r.id !== pending.id ||
        r.step !== pending.step + 1 ||
        r.node !== expectedNext
      )
        throw Error("Incompatible turn");
      if (!c.signal.aborted) {
        run.current = r;
        setNote(r.awardedXp ? "+" + r.awardedXp + " XP xếp hạng" : "");
      }
    } catch (e) {
      if (!c.signal.aborted) fail(e);
    } finally {
      if (!c.signal.aborted) {
        lock.current = false;
        setBusy(false);
        advance();
      }
    }
  }
  return {
    start,
    choose,
    busy,
    note,
    offered: (node: string, choice: string) =>
      !run.current ||
      run.current.node !== node ||
      !!run.current.choices?.some((c) => c.id === choice),
  };
}

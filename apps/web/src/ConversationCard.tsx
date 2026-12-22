import { ListeningDisclosure } from "./ListeningDisclosure.tsx";
import { LocalListening } from "./LocalListening.tsx";
import { useLayoutEffect, useRef, useState } from "react";
import {
  nextConversationTurn,
  type Conversation,
  type ConversationChoice,
} from "../../../packages/language/conversation.ts";

import { useRankedDialogue } from "./use-ranked-dialogue.ts";
import type { RankStop } from "./world-rank-client.ts";

type HistoryItem = {
  choiceId: string;
  npcZh: string;
  npcVi: string;
  choiceZh: string;
  choiceVi: string;
};

export function ConversationCard({
  scenario,
  npcLabel,
  rankStop,
  onRankedStart,
  locale = "zh-Hans-CN",
  onComplete,
  onQuest,
}: {
  scenario: Conversation;
  npcLabel: string;
  rankStop?: RankStop;
  onRankedStart?: () => void;
  locale?: string;
  onComplete?: (choiceIds: readonly string[]) => string | undefined;
  onQuest?: () => void;
}) {
  const rank = useRankedDialogue(scenario, rankStop, onRankedStart);
  const [turn, setTurn] = useState<{
    nodeId: string;
    last?: ConversationChoice;
    questFeedback?: string;
    history: HistoryItem[];
  }>();
  const [showPinyin, setShowPinyin] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const title = heading.current;
    if (!turn || !title) return;
    title.focus({ preventScroll: true });
    const dialog = title.closest("dialog");
    if (dialog) {
      const dockHeader = dialog.classList.contains("dialog-vendor-dock")
        ? (dialog.querySelector<HTMLElement>(".dialog-top")?.offsetHeight ?? 0)
        : 0;
      dialog.scrollTop +=
        title.getBoundingClientRect().top -
        dialog.getBoundingClientRect().top -
        dockHeader -
        18;
    }
  }, [turn]);

  if (!turn)
    return (
      <section
        className="word-card conversation conversation-intro"
        aria-label={scenario.title}
      >
        <h3>{scenario.title}</h3>
        <p>{scenario.contextVi}</p>
        <button
          type="button"
          className="primary"
          disabled={rank.busy}
          onClick={() =>
            void rank.start((nodeId) => setTurn({ nodeId, history: [] }))
          }
        >
          Bắt đầu hội thoại
        </button>
      </section>
    );

  const node = scenario.nodes[turn.nodeId];
  const langTag = locale === "zh-Hans-CN" ? "zh-Hans" : locale;
  const hasPinyin = langTag === "zh-Hans" && Boolean(node.npc.pinyin);
  const reading = hasPinyin && showPinyin;
  const replay = (
    <ListeningDisclosure title="Nghe lại lượt nói" key={turn.nodeId}>
      <LocalListening text={node.npc.zh} locale={locale} label="lời nhân vật" />
      {turn.last && (
        <LocalListening
          text={turn.last.zh}
          locale={locale}
          label="câu bạn đã chọn"
        />
      )}
    </ListeningDisclosure>
  );
  return (
    <section className="word-card conversation" aria-label={scenario.title}>
      {rank.note && <p role="status">{rank.note}</p>}
      {turn.history.length > 0 && (
        <div
          className="conversation-transcript"
          aria-label="Lịch sử lượt nói trước"
        >
          {turn.history.map((item, idx) => (
            <div key={idx} className="dialog-stack">
              <div className="chat-bubble npc">
                <b lang={langTag}>{item.npcZh}</b>
                <small>{item.npcVi}</small>
              </div>
              <div className="chat-bubble user">
                <b lang={langTag}>{item.choiceZh}</b>
                <small>{item.choiceVi}</small>
              </div>
            </div>
          ))}
        </div>
      )}
      <h3 ref={heading} tabIndex={-1}>
        {"choices" in node ? "Đến lượt bạn trả lời" : node.titleVi}
      </h3>
      <div className="conversation-active-line">
        <p>
          <b>{npcLabel}:</b> <span lang={langTag}>{node.npc.zh}</span>
        </p>
        {reading && <p lang="zh-Latn">{node.npc.pinyin}</p>}
        <p>{node.npc.vi}</p>
        {hasPinyin && (
          <label className="conversation-pinyin">
            <input
              type="checkbox"
              checked={showPinyin}
              onChange={(event) => setShowPinyin(event.currentTarget.checked)}
            />
            Phiên âm
          </label>
        )}
      </div>
      {"choices" in node ? (
        <>
          <p>{node.promptVi}</p>
          <div className="conversation-choices">
            {node.choices
              .filter((c) => rank.offered(turn.nodeId, c.id))
              .map((choice) => (
                <button
                  type="button"
                  key={choice.id}
                  disabled={rank.busy}
                  onClick={() => {
                    const selected = nextConversationTurn(
                      scenario,
                      turn.nodeId,
                      choice.id,
                    );
                    if (!selected) return;
                    const target = scenario.nodes[selected.next];
                    if (!target) return;
                    void rank.choose(
                      turn.nodeId,
                      selected.id,
                      selected.next,
                      () => {
                        const questFeedback =
                          "outcome" in target && target.outcome === "complete"
                            ? onComplete?.([
                                ...turn.history.map((item) => item.choiceId),
                                selected.id,
                              ])
                            : undefined;
                        setTurn({
                          nodeId: selected.next,
                          last: selected,
                          questFeedback,
                          history: [
                            ...turn.history,
                            {
                              choiceId: selected.id,
                              npcZh: node.npc.zh,
                              npcVi: node.npc.vi,
                              choiceZh: selected.zh,
                              choiceVi: selected.vi,
                            },
                          ],
                        });
                      },
                    );
                  }}
                >
                  <span lang={langTag}>{choice.zh}</span>
                  {reading && choice.pinyin && (
                    <small lang="zh-Latn">{choice.pinyin}</small>
                  )}
                  <small>{choice.vi}</small>
                </button>
              ))}
          </div>
          {replay}
          {turn.last && (
            <details className="conversation-feedback" data-pass="true">
              <summary>Vì sao câu vừa rồi phù hợp?</summary>
              <p>{turn.last.feedbackVi}</p>
            </details>
          )}
        </>
      ) : (
        <>
          {turn.last && (
            <p
              className="conversation-feedback"
              data-pass={node.outcome === "complete" ? "true" : "false"}
            >
              {turn.last.feedbackVi}
            </p>
          )}
          <p>{node.summaryVi}</p>
          {replay}
          {turn.questFeedback && (
            <>
              <p className="quest-reward" role="status">
                {turn.questFeedback}
              </p>
              {onQuest && (
                <button type="button" onClick={onQuest}>
                  Xem nhiệm vụ
                </button>
              )}
            </>
          )}
          <button
            className="primary"
            type="button"
            disabled={rank.busy}
            onClick={() =>
              void rank.start((nodeId) => setTurn({ nodeId, history: [] }))
            }
          >
            {node.outcome === "retry" ? "Thử lại" : "Chơi lại hội thoại"}
          </button>
        </>
      )}
    </section>
  );
}

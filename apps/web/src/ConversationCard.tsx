import { ListeningDisclosure } from "./ListeningDisclosure.tsx";
import { LocalListening } from "./LocalListening.tsx";
import { useLayoutEffect, useRef, useState } from "react";
import {
  nextConversationTurn,
  type Conversation,
  type ConversationChoice,
} from "../../../packages/language/conversation.ts";

export function ConversationCard({
  scenario,
  npcLabel,
  onComplete,
  onQuest,
}: {
  scenario: Conversation;
  npcLabel: string;
  onComplete?: () => string | undefined;
  onQuest?: () => void;
}) {
  const [turn, setTurn] = useState<{
    nodeId: string;
    last?: ConversationChoice;
    questFeedback?: string;
  }>();
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const title = heading.current;
    if (!turn || !title) return;
    title.focus({ preventScroll: true });
    const dialog = title.closest("dialog");
    if (dialog) {
      dialog.scrollTop +=
        title.getBoundingClientRect().top -
        dialog.getBoundingClientRect().top -
        18;
    }
  }, [turn]);

  if (!turn)
    return (
      <section className="word-card conversation" aria-label={scenario.title}>
        <h3>{scenario.title}</h3>
        <p>{scenario.contextVi}</p>
        <button
          type="button"
          className="primary"
          onClick={() => setTurn({ nodeId: scenario.start })}
        >
          Bắt đầu hội thoại
        </button>
      </section>
    );

  const node = scenario.nodes[turn.nodeId];
  const replay = (
    <ListeningDisclosure title="Nghe lại lượt nói" key={turn.nodeId}>
      <LocalListening
        text={node.npc.zh}
        locale="zh-Hans-CN"
        label="lời nhân vật"
      />
      {turn.last && (
        <LocalListening
          text={turn.last.zh}
          locale="zh-Hans-CN"
          label="câu bạn đã chọn"
        />
      )}
    </ListeningDisclosure>
  );
  return (
    <section className="word-card conversation" aria-label={scenario.title}>
      <h3 ref={heading} tabIndex={-1}>
        {"choices" in node ? "Đến lượt bạn trả lời" : node.titleVi}
      </h3>
      <p>
        <b>{npcLabel}:</b> <span lang="zh-Hans">{node.npc.zh}</span>
      </p>
      <p>{node.npc.vi}</p>
      {"choices" in node ? (
        <>
          <p>{node.promptVi}</p>
          <div className="conversation-choices">
            {node.choices.map((choice) => (
              <button
                type="button"
                key={choice.id}
                onClick={() => {
                  const selected = nextConversationTurn(
                    scenario,
                    turn.nodeId,
                    choice.id,
                  );
                  if (!selected) return;
                  const target = scenario.nodes[selected.next];
                  if (!target) return;
                  const questFeedback =
                    "outcome" in target && target.outcome === "complete"
                      ? onComplete?.()
                      : undefined;
                  setTurn({
                    nodeId: selected.next,
                    last: selected,
                    questFeedback,
                  });
                }}
              >
                <span lang="zh-Hans">{choice.zh}</span>
                <small>{choice.vi}</small>
              </button>
            ))}
          </div>
          {replay}
          {turn.last && (
            <details className="conversation-feedback">
              <summary>Vì sao câu vừa rồi phù hợp?</summary>
              <p>{turn.last.feedbackVi}</p>
            </details>
          )}
        </>
      ) : (
        <>
          {turn.last && (
            <p className="conversation-feedback">{turn.last.feedbackVi}</p>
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
            onClick={() => setTurn({ nodeId: scenario.start })}
          >
            {node.outcome === "retry" ? "Thử lại" : "Chơi lại hội thoại"}
          </button>
        </>
      )}
    </section>
  );
}

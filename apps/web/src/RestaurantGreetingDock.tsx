import { useId } from "react";
import {
  restaurantGreetingLines as lines,
  restaurantGreetingNpc,
  type GreetingAction,
  type GreetingState,
  type RestaurantGreetingNpc,
} from "./restaurant-greeting.ts";

export interface RestaurantGreetingDockProps {
  npc: RestaurantGreetingNpc;
  state: GreetingState;
  onAction: (action: GreetingAction) => void;
  onClose?: () => void;
}

type Line = (typeof lines)[keyof typeof lines];

function GreetingLine({ speaker, line }: { speaker: string; line: Line }) {
  return (
    <p style={{ marginBlock: "0.35rem", fontSize: "0.9rem" }}>
      <strong>{speaker}:</strong> <span lang="zh-Hans">{line.text}</span>{" "}
      <span lang="zh-Latn-pinyin">({line.pinyin})</span>
      <br />
      <span>{line.vietnamese}</span>
    </p>
  );
}

const actionLabel: Record<
  Exclude<GreetingState["phase"], "shaken">,
  { action: Exclude<GreetingAction, "reset">; label: string }
> = {
  ready: { action: "wave", label: "Vẫy tay chào" },
  greeted: { action: "offer-handshake", label: "Ngỏ lời bắt tay" },
  accepted: { action: "shake", label: "Bắt tay" },
  declined: { action: "offer-handshake", label: "Ngỏ lời lại" },
};

export function RestaurantGreetingDock({
  npc,
  state,
  onAction,
  onClose,
}: RestaurantGreetingDockProps) {
  const id = useId();
  if (npc !== restaurantGreetingNpc.id) return null;
  const name = restaurantGreetingNpc.name;
  const action =
    state.phase === "shaken" ? undefined : actionLabel[state.phase];
  const reply =
    state.phase === "accepted"
      ? lines.accept
      : state.phase === "declined"
        ? lines.decline
        : undefined;

  return (
    <section
      className="restaurant-greeting-dock"
      aria-labelledby={id}
      data-greeting-phase={state.phase}
      style={{
        padding: "0.65rem",
        border: "1px solid #b4c6c4",
        borderRadius: "0.8rem",
        background: "#f5faf7",
        color: "#183448",
      }}
    >
      <h3 id={id} style={{ margin: "0 0 0.4rem", fontSize: "0.95rem" }}>
        Chào {name}
      </h3>
      <div aria-live="polite" aria-atomic="true">
        {state.phase === "ready" && (
          <p style={{ marginBlock: "0.35rem" }}>
            Bạn có thể vẫy tay chào {name}.
          </p>
        )}
        {state.phase === "greeted" && (
          <>
            <GreetingLine speaker="Bạn" line={lines.wave} />
            <GreetingLine speaker={name} line={lines.reply} />
          </>
        )}
        {reply && (
          <>
            <GreetingLine speaker="Bạn" line={lines.offer} />
            <GreetingLine speaker={name} line={reply} />
          </>
        )}
        {state.phase === "shaken" && (
          <>
            <p style={{ marginBlock: "0.35rem" }}>
              Bạn và {name} bắt tay nhau.
            </p>
            <GreetingLine speaker={name} line={lines.shake} />
          </>
        )}
      </div>
      <div
        style={{
          display: "flex",
          gap: "0.4rem",
          flexWrap: "wrap",
          marginTop: "0.4rem",
        }}
      >
        {action && (
          <button
            type="button"
            className="small"
            style={{ minHeight: 44 }}
            onClick={() => onAction(action.action)}
          >
            {action.label}
          </button>
        )}
        {onClose && (
          <button
            type="button"
            className="small"
            style={{ minHeight: 44 }}
            onClick={onClose}
          >
            Đóng lời chào
          </button>
        )}
      </div>
    </section>
  );
}

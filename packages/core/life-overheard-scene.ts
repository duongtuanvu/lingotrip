import { decodeLifeClock, readLifeCalendar } from "./life-clock.ts";
import { distance, type Point } from "./world.ts";

/** In-game scenario, not guidance or hours for the actual airport. */
export const airportOverheard = {
  world: "pek-arrivals",
  listener: { x: 12, y: 8.4 },
  radius: 1.15,
  actors: { zhang: { x: 12.73, y: 6.95 }, liu: { x: 12.19, y: 9.24 } },
  turns: [
    {
      speaker: "liu",
      zh: "请问，我在哪里等乘客比较方便？",
      pinyin: "Qǐngwèn, wǒ zài nǎlǐ děng chéngkè bǐjiào fāngbiàn?",
      vi: "Xin hỏi, tôi nên đợi hành khách ở đâu cho thuận tiện?",
    },
    {
      speaker: "zhang",
      zh: "您可以在到达大厅的出口旁边等乘客。",
      pinyin: "Nín kěyǐ zài dàodá dàtīng de chūkǒu pángbiān děng chéngkè.",
      vi: "Anh có thể đợi hành khách ở bên cạnh lối ra của sảnh đến.",
    },
    {
      speaker: "liu",
      zh: "好的，我会在出口旁边等乘客，不会挡住通道。",
      pinyin:
        "Hǎo de, wǒ huì zài chūkǒu pángbiān děng chéngkè, bú huì dǎngzhù tōngdào.",
      vi: "Được, tôi sẽ đợi hành khách bên cạnh lối ra và không chắn lối đi.",
    },
    {
      speaker: "zhang",
      zh: "谢谢您配合。",
      pinyin: "Xièxie nín pèihé.",
      vi: "Cảm ơn anh đã hợp tác.",
    },
  ],
  question: {
    speaker: "player",
    zh: "请问，到达大厅的出口在哪里？",
    pinyin: "Qǐngwèn, dàodá dàtīng de chūkǒu zài nǎlǐ?",
    vi: "Xin hỏi, lối ra của sảnh đến ở đâu?",
  },
  reply: {
    speaker: "zhang",
    zh: "请跟着出口标志走。",
    pinyin: "Qǐng gēnzhe chūkǒu biāozhì zǒu.",
    vi: "Bạn hãy đi theo biển chỉ dẫn lối ra.",
  },
} as const;

export type AirportOverheardContext = Readonly<{
  mode: string;
  destination: string;
  world: string;
  opted: boolean;
  clock: unknown;
  player: Point;
  actors: readonly (Point & { id: string })[];
  clear: boolean;
  hidden: boolean;
  modal: boolean;
}>;
export type AirportOverheardState = Readonly<
  | { stage: "idle" }
  | { stage: "running"; turn: 0 | 1 | 2 | 3; elapsedMs: number }
  | { stage: "finished"; joined: boolean }
  | { stage: "closed" }
>;
export const initialAirportOverheard: AirportOverheardState = { stage: "idle" };
const turnMs = 5000;
const terminal: AirportOverheardState = { stage: "closed" };
function finite(p: Point) {
  return Number.isFinite(p.x) && Number.isFinite(p.y);
}

function eligible(input: AirportOverheardContext) {
  if (
    input.mode !== "life" ||
    input.destination !== "china" ||
    input.world !== airportOverheard.world ||
    !input.opted ||
    !input.clear ||
    !finite(input.player) ||
    distance(input.player, airportOverheard.listener) > airportOverheard.radius
  )
    return false;
  const clock = decodeLifeClock(input.clock);
  if (!clock) return false;
  const { minuteOfDay } = readLifeCalendar(clock);
  if (minuteOfDay < 480 || minuteOfDay >= 720) return false;
  return (["liu", "zhang"] as const).every((id) => {
    const [actor, ...duplicates] = input.actors.filter(
      (entry) => entry.id === id,
    );
    return (
      actor &&
      !duplicates.length &&
      finite(actor) &&
      distance(actor, airportOverheard.actors[id]) <= 0.25 &&
      distance(actor, input.player) <= 2.85
    );
  });
}

export function pulseAirportOverheard(
  state: AirportOverheardState,
  input: AirportOverheardContext,
  deltaMs: number,
): AirportOverheardState {
  if (state.stage === "closed") return state;
  if (input.hidden || input.modal) return state;
  if (!eligible(input)) return state.stage === "idle" ? state : terminal;
  if (state.stage === "finished") return state;
  if (state.stage === "idle")
    return { stage: "running", turn: 0, elapsedMs: 0 };
  if (!Number.isFinite(deltaMs) || deltaMs <= 0 || deltaMs > 250) return state;
  const elapsedMs = state.elapsedMs + Math.min(deltaMs, 100);
  if (elapsedMs < turnMs) return { ...state, elapsedMs };
  if (state.turn === 3) return { stage: "finished", joined: false };
  return {
    stage: "running",
    turn: (state.turn + 1) as 1 | 2 | 3,
    elapsedMs: 0,
  };
}

export function airportOverheardView(
  state: AirportOverheardState,
  input: AirportOverheardContext,
) {
  if (input.hidden || input.modal || !eligible(input)) return;
  if (state.stage === "running")
    return {
      turn: airportOverheard.turns[state.turn],
      canJoin: false,
    } as const;
  if (state.stage === "finished" && !state.joined)
    return { canJoin: true } as const;
}

export function joinAirportOverheard(
  state: AirportOverheardState,
  input: AirportOverheardContext,
) {
  if (
    state.stage !== "finished" ||
    state.joined ||
    input.hidden ||
    input.modal ||
    !eligible(input)
  )
    return;
  return {
    state: { stage: "finished", joined: true } satisfies AirportOverheardState,
    turns: [airportOverheard.question, airportOverheard.reply],
  } as const;
}

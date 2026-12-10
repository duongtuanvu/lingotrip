import {
  logisticsDay,
  logisticsTargets,
  type LogisticsContext,
} from "./life-logistics-shift.ts";
import type { Point } from "./world.ts";

export const logisticsDestinationTargets = {
  manager: logisticsTargets.npc,
  bench: logisticsTargets.station,
  cart: "market-delivery-cart",
  cartApproach: { x: 19.65, y: 14.8 },
  stagingRadius: 0.38,
} as const;

export const deliveryLabel = {
  id: "dongsi-02-zhou-min",
  chinese: {
    recipient: "收件人：周敏。",
    destination: "地址：东四社区服务站一楼二号窗口。",
    pinyin:
      "Shōujiànrén: Zhōu Mǐn. Dìzhǐ: Dōngsì Shèqū Fúwùzhàn yī lóu èr hào chuāngkǒu.",
  },
  correct: "dongsi-02-zhou-min",
  options: [
    {
      id: "dongsi-02-zhou-li",
      vietnamese:
        "Giao cho Chu Lệ tại quầy số 2, tầng 1 của Trạm dịch vụ cộng đồng Đông Tứ.",
    },
    {
      id: "dongsi-02-zhou-min",
      vietnamese:
        "Giao cho Chu Mẫn tại quầy số 2, tầng 1 của Trạm dịch vụ cộng đồng Đông Tứ.",
    },
    {
      id: "dongsi-01-zhou-min",
      vietnamese:
        "Giao cho Chu Mẫn tại quầy số 1, tầng 1 của Trạm dịch vụ cộng đồng Đông Tứ.",
    },
    {
      id: "beihai-02-zhou-min",
      vietnamese:
        "Giao cho Chu Mẫn tại quầy số 2, tầng 1 của Trạm dịch vụ cộng đồng Bắc Hải.",
    },
  ],
  feedback: {
    "wrong-recipient":
      "周敏 (Zhōu Mǐn) là Chu Mẫn, không phải Chu Lệ. Hãy đối chiếu lại tên người nhận.",
    "wrong-counter":
      "二号窗口 nghĩa là quầy số 2, không phải quầy số 1. 一楼 là tầng 1.",
    "wrong-station":
      "东四 (Dōngsì) là Đông Tứ, không phải Bắc Hải. Hãy đối chiếu lại tên trạm trên nhãn.",
  },
} as const;

const stages = ["requested", "label-checked", "staged", "confirmed"] as const;
type Stage = (typeof stages)[number];
export type LogisticsDestinationTicket = Readonly<{
  version: 1;
  label: typeof deliveryLabel.id;
  startedDay: number;
  stage: Stage;
}>;
export type LogisticsDestinationAction =
  | { type: "receive"; at: typeof logisticsDestinationTargets.manager }
  | {
      type: "verify";
      at: typeof logisticsDestinationTargets.bench;
      choice: string;
    }
  | {
      type: "stage";
      at: typeof logisticsDestinationTargets.cart;
      position: Point;
    }
  | { type: "confirm"; at: typeof logisticsDestinationTargets.manager };

export function nearLogisticsDestinationCart(position: Point) {
  const { cartApproach, stagingRadius } = logisticsDestinationTargets;
  return (
    Math.hypot(position.x - cartApproach.x, position.y - cartApproach.y) <=
    stagingRadius
  );
}

export function decodeLogisticsDestinationTicket(
  input: unknown,
): LogisticsDestinationTicket | undefined {
  if (!input || typeof input !== "object" || Array.isArray(input)) return;
  const value = input as Partial<LogisticsDestinationTicket>;
  if (
    value.version !== 1 ||
    value.label !== deliveryLabel.id ||
    typeof value.startedDay !== "number" ||
    !Number.isSafeInteger(value.startedDay) ||
    value.startedDay < 1 ||
    (value.startedDay - 1) % 7 >= 5 ||
    !stages.some((stage) => stage === value.stage)
  )
    return;
  return {
    version: 1,
    label: deliveryLabel.id,
    startedDay: value.startedDay,
    stage: value.stage!,
  };
}

export function readLogisticsDestination(
  context: LogisticsContext,
  time: unknown,
  approvedException: boolean,
  input: unknown,
) {
  const day = logisticsDay(context, time);
  if (!day) return { state: "closed" } as const;
  if (!approvedException) return { state: "locked" } as const;
  if (input === null) return { state: "offered", day } as const;
  const saved = decodeLogisticsDestinationTicket(input);
  if (!saved || saved.startedDay > day)
    return { state: "unavailable" } as const;
  return { state: "active", day, ticket: saved } as const;
}

export function advanceLogisticsDestination(
  context: LogisticsContext,
  time: unknown,
  approvedException: boolean,
  expectedDay: number,
  input: unknown,
  action: LogisticsDestinationAction,
) {
  const current = readLogisticsDestination(
    context,
    time,
    approvedException,
    input,
  );
  if (
    current.state === "locked" ||
    current.state === "closed" ||
    current.state === "unavailable"
  )
    return current;
  if (current.day !== expectedDay) return { state: "closed" } as const;
  const save = (value: LogisticsDestinationTicket) =>
    ({ state: "saved", value }) as const;
  const { manager, bench, cart } = logisticsDestinationTargets;
  if (current.state === "offered") {
    if (action.type === "receive" && action.at === manager)
      return save({
        version: 1,
        label: deliveryLabel.id,
        startedDay: current.day,
        stage: "requested",
      });
    return { state: "stale" } as const;
  }
  const { ticket } = current;
  const move = (stage: Stage) => save({ ...ticket, stage });
  if (
    ticket.stage === "requested" &&
    action.type === "verify" &&
    action.at === bench
  ) {
    if (action.choice === deliveryLabel.correct) return move("label-checked");
    if (action.choice === "dongsi-02-zhou-li")
      return { state: "wrong-recipient" } as const;
    if (action.choice === "dongsi-01-zhou-min")
      return { state: "wrong-counter" } as const;
    if (action.choice === "beihai-02-zhou-min")
      return { state: "wrong-station" } as const;
  }
  if (
    ticket.stage === "label-checked" &&
    action.type === "stage" &&
    action.at === cart
  ) {
    return nearLogisticsDestinationCart(action.position)
      ? move("staged")
      : ({ state: "not-at-cart" } as const);
  }
  if (
    ticket.stage === "staged" &&
    action.type === "confirm" &&
    action.at === manager
  )
    return move("confirmed");
  return { state: "stale" } as const;
}

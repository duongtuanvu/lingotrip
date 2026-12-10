/** Transient, pilot-only social interaction. Does not alter dialogue or learning state. */
export const restaurantGreetingNpc = {
  id: "gao",
  name: "Cao Giai",
} as const;

export type RestaurantGreetingNpc = typeof restaurantGreetingNpc.id;
export type GreetingPhase =
  | "ready"
  | "greeted"
  | "accepted"
  | "declined"
  | "shaken";
export type GreetingGesture = "wave" | "handshake";
export type GreetingAction = "wave" | "offer-handshake" | "shake" | "reset";

export type GreetingState = Readonly<{
  phase: GreetingPhase;
  gesture: GreetingGesture | null;
}>;
export type GreetingContext = Readonly<{
  /** An unknown or moved NPC may not accept any action. */
  npcId: string | undefined;
  nearby: boolean;
  /** False while either participant is occupied, e.g. seated or carrying food. */
  handsFree: boolean;
}>;

export const createGreetingState = (): GreetingState => ({
  phase: "ready",
  gesture: null,
});

export function applyRestaurantGreeting(
  state: GreetingState,
  action: GreetingAction,
  context: GreetingContext,
): GreetingState {
  if (action === "reset") return createGreetingState();
  if (context.npcId !== restaurantGreetingNpc.id || !context.nearby)
    return createGreetingState();

  switch (action) {
    case "wave":
      if (state.phase !== "ready") return state;
      return { phase: "greeted", gesture: "wave" };
    case "offer-handshake":
      if (state.phase !== "greeted" && state.phase !== "declined") return state;
      return context.handsFree
        ? { phase: "accepted", gesture: null }
        : { phase: "declined", gesture: null };
    case "shake":
      if (state.phase !== "accepted") return state;
      return context.handsFree
        ? { phase: "shaken", gesture: "handshake" }
        : { phase: "declined", gesture: null };
  }
}

export const restaurantGreetingLines = {
  wave: { text: "你好！", pinyin: "Nǐ hǎo!", vietnamese: "Xin chào!" },
  reply: {
    text: "你好，欢迎光临！",
    pinyin: "Nǐ hǎo, huānyíng guānglín!",
    vietnamese: "Xin chào, mời bạn vào!",
  },
  offer: {
    text: "我们可以握个手吗？",
    pinyin: "Wǒmen kěyǐ wò ge shǒu ma?",
    vietnamese: "Chúng ta bắt tay được không?",
  },
  accept: {
    text: "当然可以。",
    pinyin: "Dāngrán kěyǐ.",
    vietnamese: "Được chứ.",
  },
  decline: {
    text: "不好意思，现在不太方便。",
    pinyin: "Bù hǎoyìsi, xiànzài bú tài fāngbiàn.",
    vietnamese: "Xin lỗi, bây giờ không tiện lắm.",
  },
  shake: {
    text: "很高兴认识你。",
    pinyin: "Hěn gāoxìng rènshi nǐ.",
    vietnamese: "Rất vui được gặp bạn.",
  },
} as const;

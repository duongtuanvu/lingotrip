import type { Conversation } from "./conversation.ts";

export const orderCorrection = {
  world: "restaurant",
  npc: "gao",
  tray: "pickup-tray",
  clue: "Trên khay có một đĩa sủi cảo. Bạn đã gọi một bát mì bò, nên đây không phải món của bạn.",
} as const;

export const orderCorrectionConversation = {
  id: "restaurant-correct-order-v1",
  title: "Nhờ đổi món phục vụ nhầm",
  contextVi:
    "Bạn đã gọi một bát mì bò nhưng quầy nhận món lại đưa một đĩa sủi cảo. Bạn hãy nhờ nhân viên kiểm tra lại.",
  start: "start",
  nodes: {
    start: {
      npc: {
        zh: "这是您的饺子。请问还需要什么吗？",
        vi: "Đây là đĩa sủi cảo của quý khách. Quý khách có cần thêm gì không ạ?",
      },
      promptVi:
        "Bạn sẽ nói gì để nhân viên biết rằng bạn đã gọi một bát mì bò?",
      choices: [
        {
          id: "correct-order",
          zh: "不好意思，我点的是一碗牛肉面，不是饺子。",
          vi: "Xin lỗi, tôi gọi một bát mì bò, không phải sủi cảo.",
          feedbackVi:
            "Cấu trúc 我点的是… dùng để nhắc lại món bạn đã gọi. 一碗牛肉面 là một bát mì bò.",
          next: "fixed",
        },
        {
          id: "request-bill",
          zh: "您好，我想买单。",
          vi: "Xin chào, tôi muốn thanh toán hóa đơn.",
          feedbackVi:
            "Câu này yêu cầu thanh toán nhưng chưa nói món nào bị phục vụ nhầm.",
          next: "retry",
        },
      ],
    },
    fixed: {
      npc: {
        zh: "对不起，我拿错了。我这就给您换一碗牛肉面。",
        vi: "Tôi xin lỗi vì đã mang nhầm món. Tôi sẽ đổi cho quý khách một bát mì bò ngay.",
      },
      outcome: "complete",
      titleVi: "Nhân viên đã xác nhận đổi món",
      summaryVi:
        "Nhân viên đã nhận ra nhầm lẫn và xác nhận sẽ đổi đĩa sủi cảo thành một bát mì bò.",
    },
    retry: {
      npc: {
        zh: "好的。不过这道菜是您点的吗？",
        vi: "Vâng. Nhưng món này có phải do quý khách gọi không ạ?",
      },
      outcome: "retry",
      titleVi: "Bạn chưa nói rõ món bị nhầm",
      summaryVi: "Bạn có thể thử lại và nói rõ rằng bạn đã gọi một bát mì bò.",
    },
  },
} as const satisfies Conversation;

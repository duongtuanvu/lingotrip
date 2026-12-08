import type { Conversation } from "./conversation.ts";

/** Fictional practice conversation, not live airport information. */
export const airportConversation = {
  id: "airport-baggage-v1",
  title: "Hỏi nơi nhận hành lý",
  contextVi:
    "Bạn vừa xuống máy bay ở Bắc Kinh. Bạn đang ở khu đến và cần tìm băng chuyền để lấy hành lý ký gửi.",
  start: "greeting",
  nodes: {
    greeting: {
      npc: {
        zh: "您好，我可以帮您做什么？",
        vi: "Xin chào, tôi có thể giúp gì cho quý khách ạ?",
      },
      promptVi: "Bạn sẽ hỏi nhân viên sân bay câu nào để tìm nơi lấy hành lý?",
      choices: [
        {
          id: "buy-ticket",
          zh: "请问，我可以在哪里买机票？",
          vi: "Xin hỏi, tôi có thể mua vé máy bay ở đâu ạ?",
          feedbackVi:
            "Bạn đang hỏi nơi mua vé máy bay. Cụm 买机票 nghĩa là mua vé máy bay, không phải lấy hành lý.",
          next: "ticket-counter",
        },
        {
          id: "get-bags",
          zh: "请问，我可以在哪里取行李？",
          vi: "Xin hỏi, tôi có thể lấy hành lý ở đâu ạ?",
          feedbackVi:
            "Bạn đã nêu đúng việc cần làm. Cụm 取行李 nghĩa là lấy hành lý.",
          next: "look-up",
        },
      ],
    },
    "look-up": {
      npc: {
        zh: "您可以在屏幕上查看您航班的行李转盘号码。",
        vi: "Quý khách có thể xem số băng chuyền hành lý của chuyến bay mình trên màn hình.",
      },
      promptVi:
        "Bạn có thể tự xem bảng hoặc nhờ nhân viên tra giúp. Bạn muốn trả lời thế nào?",
      choices: [
        {
          id: "check-screen",
          zh: "我现在去看屏幕，谢谢您。",
          vi: "Bây giờ tôi sẽ đi xem màn hình. Tôi cảm ơn anh/chị.",
          feedbackVi:
            "Bạn nói rõ mình sẽ xem màn hình. Cụm 看屏幕 nghĩa là xem màn hình.",
          next: "screen",
        },
        {
          id: "ask-assistance",
          zh: "您可以帮我查一下行李转盘号码吗？",
          vi: "Anh/chị có thể tra giúp tôi số băng chuyền hành lý được không ạ?",
          feedbackVi:
            "Bạn có thể dùng 您可以帮我…吗 để nhờ người đối diện giúp mình một cách lịch sự.",
          next: "staff",
        },
      ],
    },
    "ticket-counter": {
      npc: {
        zh: "您要买机票，还是要取行李？",
        vi: "Quý khách muốn mua vé máy bay hay muốn lấy hành lý ạ?",
      },
      outcome: "retry",
      titleVi: "Bạn cần nói rõ mình muốn lấy hành lý",
      summaryVi:
        "Nhân viên chưa biết bạn muốn lấy hành lý. Bạn hãy thử lại và dùng cụm 取行李 để nói rõ nhu cầu.",
    },
    screen: {
      npc: {
        zh: "您可以在屏幕上找到您的航班。",
        vi: "Quý khách có thể tìm chuyến bay của mình trên màn hình.",
      },
      outcome: "complete",
      titleVi: "Bạn đã hỏi được cách tìm băng chuyền",
      summaryVi:
        "Bạn đã biết cách tự tìm băng chuyền hành lý: hãy tìm chuyến bay của mình trên màn hình rồi xem số băng chuyền tương ứng.",
    },
    staff: {
      npc: {
        zh: "请您告诉我您的航班号，我帮您查。",
        vi: "Quý khách vui lòng cho tôi biết số hiệu chuyến bay để tôi tra giúp quý khách.",
      },
      outcome: "complete",
      titleVi: "Bạn đã nhờ nhân viên tra số băng chuyền",
      summaryVi:
        "Bạn đã nhờ nhân viên tra số băng chuyền. Bạn có thể đưa thẻ lên máy bay để nhân viên xem số hiệu chuyến bay.",
    },
  },
} as const satisfies Conversation;

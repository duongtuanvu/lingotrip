import type { Conversation } from "./conversation.ts";

// Original practice scenes, not real fares, timetables or directions.
export const metroConversation = {
  id: "metro-ticket-v1",
  title: "Mua vé tàu điện",
  contextVi:
    "Bạn đang ở ga Đông Trực Môn trong game. Bạn muốn mua một vé tàu điện để đến ga Tây Đơn.",
  start: "start",
  nodes: {
    start: {
      npc: {
        zh: "您好，您想去哪一站？",
        vi: "Xin chào, quý khách muốn đến ga nào ạ?",
      },
      promptVi:
        "Bạn sẽ nói câu nào để nhân viên biết bạn muốn mua vé đi ga Tây Đơn?",
      choices: [
        {
          id: "buy",
          zh: "您好，我想买一张到西单站的地铁票。",
          vi: "Xin chào, tôi muốn mua một vé tàu điện đi ga Tây Đơn.",
          feedbackVi:
            "Bạn đã nói rõ số vé và ga đến. Trong 一张地铁票, 张 là lượng từ dùng để đếm vé.",
          next: "choose",
        },
        {
          id: "return",
          zh: "您好，我想退这张地铁票。",
          vi: "Xin chào, tôi muốn trả lại vé tàu điện này.",
          feedbackVi:
            "Cụm 退这张地铁票 nghĩa là trả lại vé này, không phải mua vé mới.",
          next: "retry",
        },
      ],
    },
    choose: {
      npc: {
        zh: "好的，您还需要我帮您查什么吗？",
        vi: "Vâng, quý khách có cần tôi tra thêm thông tin gì không ạ?",
      },
      promptVi:
        "Sau khi hỏi mua vé, bạn muốn hỏi giá vé hay hỏi mình có cần đổi tuyến không?",
      choices: [
        {
          id: "fare",
          zh: "请问，这张地铁票多少钱？",
          vi: "Xin hỏi, vé tàu điện này giá bao nhiêu tiền ạ?",
          feedbackVi:
            "Bạn đang hỏi giá của tấm vé vừa chọn. Cụm 多少钱 nghĩa là bao nhiêu tiền.",
          next: "fare",
        },
        {
          id: "transfer",
          zh: "请问，我去西单站需要换乘吗？",
          vi: "Xin hỏi, tôi đi ga Tây Đơn có cần đổi tuyến không ạ?",
          feedbackVi:
            "Bạn đã nêu ga đến khi hỏi. 换乘 nghĩa là chuyển sang một tuyến hoặc phương tiện khác.",
          next: "transfer",
        },
      ],
    },
    retry: {
      npc: {
        zh: "您是要买一张新票，还是要退这张票？",
        vi: "Quý khách muốn mua một vé mới hay muốn trả lại vé này ạ?",
      },
      outcome: "retry",
      titleVi: "Bạn cần nói rõ mình muốn mua vé",
      summaryVi:
        "Bạn hãy thử lại và dùng 买 để hỏi mua một vé tàu điện đi ga Tây Đơn.",
    },
    fare: {
      npc: {
        zh: "您可以在屏幕上看到这张票的价格。",
        vi: "Quý khách có thể xem giá của vé này trên màn hình.",
      },
      outcome: "complete",
      titleVi: "Bạn đã hỏi được cách xem giá vé",
      summaryVi:
        "Nhân viên chỉ bạn xem giá vé trên màn hình. Bạn có thể kiểm tra giá trước khi thanh toán.",
    },
    transfer: {
      npc: {
        zh: "我可以在地图上给您指出换乘路线。",
        vi: "Tôi có thể chỉ đường đi và chỗ đổi tuyến nếu cần trên bản đồ cho quý khách.",
      },
      outcome: "complete",
      titleVi: "Bạn đã nhờ nhân viên chỉ tuyến tàu",
      summaryVi:
        "Nhân viên có thể chỉ đường đi trên bản đồ tàu điện. Bạn có thể nhìn bản đồ để biết cần xuống hoặc đổi tuyến ở đâu.",
    },
  },
} as const satisfies Conversation;

export const streetConversation = {
  id: "street-directions-v1",
  title: "Hỏi đường đến cửa hàng",
  contextVi:
    "Bạn đang đi bộ trong khu phố Đông Thành. Bạn muốn tìm một cửa hàng tiện lợi gần đây.",
  start: "start",
  nodes: {
    start: {
      npc: {
        zh: "您好，您需要帮忙吗？",
        vi: "Xin chào, bạn có cần tôi giúp gì không?",
      },
      promptVi: "Bạn sẽ hỏi câu nào để tìm một cửa hàng tiện lợi gần đây?",
      choices: [
        {
          id: "station",
          zh: "请问，这附近有地铁站吗？",
          vi: "Xin hỏi, gần đây có ga tàu điện không ạ?",
          feedbackVi:
            "Câu này hỏi về 地铁站, tức là ga tàu điện. Bạn chưa hỏi nơi có cửa hàng tiện lợi.",
          next: "retry",
        },
        {
          id: "store",
          zh: "请问，这附近有便利店吗？",
          vi: "Xin hỏi, gần đây có cửa hàng tiện lợi không ạ?",
          feedbackVi:
            "Bạn đã nêu rõ địa điểm cần tìm. 便利店 nghĩa là cửa hàng tiện lợi.",
          next: "choose",
        },
      ],
    },
    choose: {
      npc: {
        zh: "有一家便利店。您沿着这条路往前走，到了路口以后再向右转。",
        vi: "Gần đây có một cửa hàng tiện lợi. Bạn đi thẳng theo con đường này rồi rẽ phải khi tới giao lộ.",
      },
      promptVi:
        "Bạn có thể nhắc lại hướng đi hoặc hỏi thêm một địa điểm dễ nhận ra. Bạn muốn trả lời thế nào?",
      choices: [
        {
          id: "repeat",
          zh: "我先走到路口，再向右转，对吗？",
          vi: "Tôi đi đến giao lộ trước rồi rẽ phải, đúng không ạ?",
          feedbackVi:
            "Bạn đã nhắc lại thứ tự chỉ dẫn. 先…再… có nghĩa là làm việc này trước rồi làm việc kia.",
          next: "repeat",
        },
        {
          id: "landmark",
          zh: "请问，那家便利店旁边有什么店？",
          vi: "Xin hỏi, bên cạnh cửa hàng tiện lợi đó là cửa hàng gì ạ?",
          feedbackVi:
            "Bạn đang hỏi một địa điểm để dễ nhận ra cửa hàng. 旁边 nghĩa là bên cạnh.",
          next: "landmark",
        },
      ],
    },
    retry: {
      npc: {
        zh: "您想去地铁站，还是想去附近的便利店？",
        vi: "Bạn muốn đến ga tàu điện hay đến cửa hàng tiện lợi gần đây?",
      },
      outcome: "retry",
      titleVi: "Bạn cần nói rõ địa điểm muốn tìm",
      summaryVi:
        "Bạn hãy thử lại và dùng 便利店 để nói rằng bạn đang tìm một cửa hàng tiện lợi.",
    },
    repeat: {
      npc: {
        zh: "对，您到了路口以后再向右转。",
        vi: "Đúng rồi, bạn rẽ phải sau khi tới giao lộ.",
      },
      outcome: "complete",
      titleVi: "Bạn đã xác nhận hướng đi",
      summaryVi:
        "Bạn đã xác nhận đúng thứ tự: đi đến giao lộ trước, rồi mới rẽ phải.",
    },
    landmark: {
      npc: {
        zh: "那家便利店旁边有一家面包店。",
        vi: "Bên cạnh cửa hàng tiện lợi đó có một tiệm bánh mì.",
      },
      outcome: "complete",
      titleVi: "Bạn đã tìm được một điểm mốc",
      summaryVi:
        "Bạn có thể tìm tiệm bánh mì để nhận ra cửa hàng tiện lợi bên cạnh.",
    },
  },
} as const satisfies Conversation;

export const restaurantConversation = {
  id: "restaurant-order-v1",
  title: "Gọi món tại quán ăn",
  contextVi:
    "Bạn vừa ngồi vào bàn tại quán ăn trong game. Bạn muốn gọi một bát mì bò và chọn có gọi thêm đồ uống hay không.",
  start: "start",
  nodes: {
    start: {
      npc: {
        zh: "您好，您想吃点儿什么？",
        vi: "Xin chào, quý khách muốn ăn món gì ạ?",
      },
      promptVi: "Bạn sẽ gọi một bát mì bò bằng câu nào?",
      choices: [
        {
          id: "noodles",
          zh: "您好，我想要一碗牛肉面。",
          vi: "Xin chào, tôi muốn gọi một bát mì bò.",
          feedbackVi:
            "Bạn đã gọi đúng món và nêu số lượng. Trong 一碗牛肉面, 碗 là lượng từ dùng để đếm số bát.",
          next: "choose",
        },
        {
          id: "bill",
          zh: "您好，我想买单。",
          vi: "Xin chào, tôi muốn thanh toán hóa đơn.",
          feedbackVi:
            "Cụm 买单 dùng để yêu cầu thanh toán. Bạn chưa gọi món ăn.",
          next: "retry",
        },
      ],
    },
    choose: {
      npc: {
        zh: "好的，您要一碗牛肉面。您还想喝点儿什么吗？",
        vi: "Vâng, quý khách gọi một bát mì bò. Quý khách có muốn uống thêm gì không ạ?",
      },
      promptVi: "Bạn muốn gọi một cốc trà nóng hay chỉ gọi một bát mì bò?",
      choices: [
        {
          id: "tea",
          zh: "我还想要一杯热茶，谢谢您。",
          vi: "Tôi muốn gọi thêm một cốc trà nóng. Tôi cảm ơn anh/chị.",
          feedbackVi:
            "Bạn đã nói rõ đồ uống và số lượng. Trong 一杯热茶, 杯 là lượng từ dùng để đếm cốc.",
          next: "tea",
        },
        {
          id: "skip",
          zh: "我先不点饮料，只要一碗牛肉面，谢谢您。",
          vi: "Tôi chưa gọi đồ uống, tôi chỉ gọi một bát mì bò. Tôi cảm ơn anh/chị.",
          feedbackVi:
            "Bạn đã từ chối đồ uống lịch sự và xác nhận lại món mình muốn.",
          next: "skip",
        },
      ],
    },
    retry: {
      npc: {
        zh: "您是想先点菜，还是想买单？",
        vi: "Quý khách muốn gọi món trước hay muốn thanh toán hóa đơn ạ?",
      },
      outcome: "retry",
      titleVi: "Bạn cần gọi món trước",
      summaryVi: "Bạn hãy thử lại và nói rõ rằng mình muốn gọi một bát mì bò.",
    },
    tea: {
      npc: {
        zh: "好的，我给您上一碗牛肉面和一杯热茶。",
        vi: "Vâng, tôi sẽ mang ra cho quý khách một bát mì bò và một cốc trà nóng.",
      },
      outcome: "complete",
      titleVi: "Bạn đã gọi mì bò và trà nóng",
      summaryVi:
        "Nhân viên đã nhắc lại đúng số lượng: một bát mì bò và một cốc trà nóng.",
    },
    skip: {
      npc: {
        zh: "好的，我先给您上一碗牛肉面。",
        vi: "Vâng, trước hết tôi sẽ mang ra cho quý khách một bát mì bò.",
      },
      outcome: "complete",
      titleVi: "Bạn đã gọi một bát mì bò",
      summaryVi: "Nhân viên đã ghi một bát mì bò và không thêm đồ uống.",
    },
  },
} as const satisfies Conversation;

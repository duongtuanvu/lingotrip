import type { Conversation } from "./conversation.ts";

// Original practice scenes; no live store policies, routes, or opening hours.
export const convenienceConversation = {
  id: "convenience-return-v1",
  title: "Trả hàng ở cửa hàng tiện lợi",
  contextVi:
    "Bạn mua nhầm một chai nước ở cửa hàng này. Chai nước chưa mở và bạn mang theo hóa đơn.",
  start: "start",
  nodes: {
    start: {
      npc: {
        zh: "您好，我可以帮您做什么？",
        vi: "Xin chào, tôi có thể giúp gì cho quý khách ạ?",
      },
      promptVi:
        "Bạn nói thế nào để chủ cửa hàng biết mình muốn trả lại chai nước?",
      choices: [
        {
          id: "return",
          zh: "您好，我想退这瓶水。",
          vi: "Xin chào, tôi muốn trả lại chai nước này.",
          feedbackVi:
            "Bạn đã nêu rõ món hàng muốn trả. 瓶 là lượng từ dùng cho chai.",
          next: "options",
        },
        {
          id: "buy",
          zh: "您好，我想再买一瓶水。",
          vi: "Xin chào, tôi muốn mua thêm một chai nước.",
          feedbackVi:
            "Cụm 再买 nghĩa là mua thêm. Bạn chưa nói mình muốn trả hàng.",
          next: "retry",
        },
      ],
    },
    options: {
      npc: {
        zh: "请您给我看一下小票。我先看看这瓶水能不能退换。",
        vi: "Quý khách cho tôi xem hóa đơn. Tôi sẽ kiểm tra xem chai nước này có thể đổi hoặc trả được không.",
      },
      promptVi:
        "Bạn muốn hỏi cách đổi sang sản phẩm khác hay hỏi cách nhận lại tiền?",
      choices: [
        {
          id: "exchange",
          zh: "请问，我可以换一瓶无糖茶吗？",
          vi: "Xin hỏi, tôi có thể đổi sang một chai trà không đường không ạ?",
          feedbackVi: "Bạn đã nói rõ món muốn đổi sang. 换 nghĩa là đổi.",
          next: "exchange",
        },
        {
          id: "refund",
          zh: "如果可以退货，请问我怎么拿回这笔钱？",
          vi: "Nếu trả được hàng, xin hỏi tôi nhận lại khoản tiền này bằng cách nào ạ?",
          feedbackVi:
            "Bạn hỏi về cách nhận lại tiền, nhưng chưa mặc định rằng cửa hàng sẽ chấp nhận trả hàng.",
          next: "refund",
        },
      ],
    },
    retry: {
      npc: {
        zh: "您是想买一瓶水，还是想退这瓶水？",
        vi: "Quý khách muốn mua một chai nước hay muốn trả lại chai này ạ?",
      },
      outcome: "retry",
      titleVi: "Bạn cần nói rõ mình muốn trả hàng",
      summaryVi:
        "Bạn hãy thử lại và dùng 退 để nói rằng mình muốn trả lại chai nước đã mua.",
    },
    exchange: {
      npc: {
        zh: "我先检查这瓶水，再告诉您能不能换。",
        vi: "Tôi sẽ kiểm tra chai nước này trước rồi báo quý khách có đổi được không.",
      },
      outcome: "complete",
      titleVi: "Bạn đã hỏi cách đổi chai nước",
      summaryVi:
        "Bạn đã nói rõ mình muốn đổi sang một chai trà không đường. Chủ cửa hàng sẽ kiểm tra trước khi trả lời.",
    },
    refund: {
      npc: {
        zh: "我先查一下小票，再告诉您怎么退款。",
        vi: "Tôi sẽ kiểm tra hóa đơn trước rồi hướng dẫn quý khách cách nhận lại tiền.",
      },
      outcome: "complete",
      titleVi: "Bạn đã hỏi cách nhận lại tiền",
      summaryVi:
        "Chủ cửa hàng sẽ xem hóa đơn để kiểm tra. Bạn chưa được thông báo rằng khoản tiền đã được hoàn.",
    },
  },
} as const satisfies Conversation;

export const marketConversation = {
  id: "market-apples-v1",
  title: "Mua táo ở chợ",
  contextVi:
    "Bạn muốn mua hai quả táo ở chợ. Bạn đang nói chuyện với người bán ở quầy trái cây.",
  start: "start",
  nodes: {
    start: {
      npc: {
        zh: "您好，您想买什么水果？",
        vi: "Xin chào, quý khách muốn mua loại trái cây nào ạ?",
      },
      promptVi: "Bạn sẽ nói câu nào để người bán lấy đúng hai quả táo?",
      choices: [
        {
          id: "pear",
          zh: "您好，我想买两个梨。",
          vi: "Xin chào, tôi muốn mua hai quả lê.",
          feedbackVi: "梨 nghĩa là quả lê. Bạn cần dùng 苹果 để gọi quả táo.",
          next: "retry",
        },
        {
          id: "apple",
          zh: "您好，我想买两个苹果。",
          vi: "Xin chào, tôi muốn mua hai quả táo.",
          feedbackVi:
            "Bạn đã nêu đúng loại trái cây và số lượng. Trong 两个苹果, 个 là lượng từ đếm quả.",
          next: "options",
        },
      ],
    },
    options: {
      npc: {
        zh: "好的，我给您挑两个苹果。",
        vi: "Vâng, tôi sẽ chọn cho quý khách hai quả táo.",
      },
      promptVi:
        "Bạn muốn hỏi tổng giá của hai quả táo hay nhờ người bán cho táo vào túi?",
      choices: [
        {
          id: "price",
          zh: "请问，这两个苹果一共多少钱？",
          vi: "Xin hỏi, tổng giá của hai quả táo này là bao nhiêu tiền ạ?",
          feedbackVi:
            "Cụm 一共多少钱 dùng để hỏi tổng giá của các món vừa chọn.",
          next: "price",
        },
        {
          id: "bag",
          zh: "您可以把这两个苹果装进袋子里吗？",
          vi: "Anh/chị có thể cho hai quả táo này vào túi được không ạ?",
          feedbackVi:
            "Bạn đã nói rõ thứ cần cho vào túi. 袋子 nghĩa là cái túi.",
          next: "bag",
        },
      ],
    },
    retry: {
      npc: {
        zh: "您想买两个梨，还是想买两个苹果？",
        vi: "Quý khách muốn mua hai quả lê hay hai quả táo ạ?",
      },
      outcome: "retry",
      titleVi: "Bạn cần nói đúng loại trái cây",
      summaryVi:
        "Bạn hãy thử lại và dùng 苹果 để nói rằng mình muốn mua hai quả táo.",
    },
    price: {
      npc: {
        zh: "我先称一下这两个苹果，再告诉您总价。",
        vi: "Tôi sẽ cân hai quả táo này trước rồi báo tổng giá cho quý khách.",
      },
      outcome: "complete",
      titleVi: "Bạn đã hỏi tổng giá của hai quả táo",
      summaryVi:
        "Người bán sẽ cân hai quả táo để tính giá. Bạn đã hỏi tổng giá, không phải giá của một quả.",
    },
    bag: {
      npc: {
        zh: "好的，我把这两个苹果装进袋子里。",
        vi: "Vâng, tôi sẽ cho hai quả táo này vào túi.",
      },
      outcome: "complete",
      titleVi: "Bạn đã nhờ người bán cho táo vào túi",
      summaryVi: "Người bán hiểu rằng bạn muốn cho cả hai quả táo vào túi.",
    },
  },
} as const satisfies Conversation;

export const beihaiConversation = {
  id: "beihai-boat-v1",
  title: "Hỏi về chuyến đi thuyền",
  contextVi:
    "Bạn gặp Marta bên hồ Bắc Hải trong game. Bạn muốn biết nên đến đâu để hỏi về chuyến đi thuyền.",
  start: "start",
  nodes: {
    start: {
      npc: {
        zh: "你好，你想在湖边做什么？",
        vi: "Chào bạn, bạn muốn làm gì ở bên hồ?",
      },
      promptVi: "Bạn nói thế nào để Marta biết mình muốn đi thuyền trên hồ?",
      choices: [
        {
          id: "boat",
          zh: "你好，我想在湖上坐船。",
          vi: "Chào bạn, tôi muốn đi thuyền trên hồ.",
          feedbackVi:
            "Bạn đã nói rõ mình muốn đi thuyền. Cụm 坐船 nghĩa là đi bằng thuyền.",
          next: "options",
        },
        {
          id: "swim",
          zh: "你好，我想在湖里游泳。",
          vi: "Chào bạn, tôi muốn bơi trong hồ.",
          feedbackVi:
            "Cụm 游泳 nghĩa là bơi. Mục tiêu của bạn trong tình huống này là đi thuyền.",
          next: "retry",
        },
      ],
    },
    options: {
      npc: {
        zh: "我们可以先找码头，再问工作人员。",
        vi: "Chúng ta có thể tìm bến thuyền trước, rồi hỏi nhân viên.",
      },
      promptVi:
        "Bạn muốn hỏi cách tìm bến thuyền hay hỏi nhân viên có áo phao không?",
      choices: [
        {
          id: "pier",
          zh: "你可以在地图上指一下码头吗？",
          vi: "Bạn có thể chỉ vị trí bến thuyền trên bản đồ được không?",
          feedbackVi: "Bạn đã nói rõ nơi muốn tìm. 码头 nghĩa là bến thuyền.",
          next: "pier",
        },
        {
          id: "vest",
          zh: "上船前，我们可以先问问工作人员有没有救生衣吗？",
          vi: "Trước khi lên thuyền, chúng ta hỏi nhân viên xem có áo phao được không?",
          feedbackVi:
            "Bạn đã hỏi về thiết bị an toàn. 救生衣 nghĩa là áo phao cứu sinh.",
          next: "vest",
        },
      ],
    },
    retry: {
      npc: {
        zh: "你想坐船，还是想在湖边散步？",
        vi: "Bạn muốn đi thuyền hay muốn đi dạo bên hồ?",
      },
      outcome: "retry",
      titleVi: "Bạn cần nói mình muốn đi thuyền",
      summaryVi:
        "Bạn hãy thử lại và dùng 坐船 để nói rằng mình muốn đi thuyền trên hồ.",
    },
    pier: {
      npc: {
        zh: "可以，我帮你在地图上找码头。",
        vi: "Được, tôi sẽ giúp bạn tìm bến thuyền trên bản đồ.",
      },
      outcome: "complete",
      titleVi: "Bạn đã nhờ Marta tìm bến thuyền",
      summaryVi: "Marta sẽ cùng bạn xem bản đồ để tìm bến thuyền.",
    },
    vest: {
      npc: {
        zh: "可以，我们上船前先问工作人员。",
        vi: "Được, chúng ta sẽ hỏi nhân viên trước khi lên thuyền.",
      },
      outcome: "complete",
      titleVi: "Bạn đã hỏi về áo phao trước chuyến đi",
      summaryVi:
        "Bạn và Marta sẽ hỏi nhân viên xem có áo phao phù hợp trước khi lên thuyền.",
    },
  },
} as const satisfies Conversation;

export const palaceConversation = {
  id: "palace-visit-v1",
  title: "Chuẩn bị tham quan Cố Cung",
  contextVi:
    "Bạn đã đặt vé tham quan Cố Cung trước. Bạn muốn nhờ hướng dẫn viên chỉ bước tiếp theo.",
  start: "start",
  nodes: {
    start: {
      npc: {
        zh: "您好，您已经预约参观了吗？",
        vi: "Xin chào, quý khách đã đặt lịch tham quan chưa ạ?",
      },
      promptVi:
        "Bạn nói thế nào để hướng dẫn viên biết mình đã đặt vé tham quan?",
      choices: [
        {
          id: "no-booking",
          zh: "您好，我还没有预约参观。",
          vi: "Xin chào, tôi chưa đặt lịch tham quan.",
          feedbackVi:
            "Cụm 还没有 nghĩa là vẫn chưa. Trong tình huống này, bạn đã đặt vé trước.",
          next: "retry",
        },
        {
          id: "booked",
          zh: "您好，我已经预约参观了。",
          vi: "Xin chào, tôi đã đặt lịch tham quan rồi.",
          feedbackVi: "Cụm 已经…了 cho biết việc đặt lịch đã hoàn tất.",
          next: "options",
        },
      ],
    },
    options: {
      npc: {
        zh: "好的，您想先了解什么？",
        vi: "Vâng, quý khách muốn tìm hiểu điều gì trước ạ?",
      },
      promptVi: "Bạn muốn hỏi nơi kiểm vé hay hỏi về thiết bị thuyết minh?",
      choices: [
        {
          id: "entrance",
          zh: "请问，我应该在哪里检票？",
          vi: "Xin hỏi, tôi cần đến đâu để kiểm vé ạ?",
          feedbackVi: "Bạn đang hỏi vị trí kiểm vé. 检票 nghĩa là kiểm tra vé.",
          next: "entrance",
        },
        {
          id: "guide",
          zh: "请问，我在哪里可以租语音导览器？",
          vi: "Xin hỏi, tôi có thể thuê thiết bị thuyết minh ở đâu ạ?",
          feedbackVi:
            "Bạn đã hỏi nơi thuê thiết bị để nghe thuyết minh khi tham quan.",
          next: "guide",
        },
      ],
    },
    retry: {
      npc: {
        zh: "我可以帮您看看预约信息。",
        vi: "Tôi có thể giúp quý khách xem thông tin đặt lịch.",
      },
      outcome: "retry",
      titleVi: "Bạn cần nói rằng mình đã đặt lịch",
      summaryVi:
        "Bạn hãy thử lại và dùng 已经 để nói rõ rằng mình đã đặt lịch tham quan rồi.",
    },
    entrance: {
      npc: {
        zh: "我在地图上给您指出检票口。",
        vi: "Tôi sẽ chỉ cho quý khách vị trí lối kiểm vé trên bản đồ.",
      },
      outcome: "complete",
      titleVi: "Bạn đã hỏi được nơi kiểm vé",
      summaryVi:
        "Hướng dẫn viên sẽ chỉ lối kiểm vé trên bản đồ. Bạn vẫn cần làm theo hướng dẫn tại nơi tham quan.",
    },
    guide: {
      npc: {
        zh: "您可以先到服务台问问语音导览器的租借情况。",
        vi: "Quý khách có thể đến quầy dịch vụ để hỏi về việc thuê thiết bị thuyết minh.",
      },
      outcome: "complete",
      titleVi: "Bạn đã hỏi nơi thuê thiết bị thuyết minh",
      summaryVi:
        "Hướng dẫn viên chỉ bạn hỏi ở quầy dịch vụ. Bạn có thể kiểm tra xem thiết bị còn cho thuê không.",
    },
  },
} as const satisfies Conversation;

export const hutongConversation = {
  id: "hutong-photo-v1",
  title: "Xin phép chụp ảnh ở Hutong",
  contextVi:
    "Bạn đang đứng trong ngõ Hutong. Bạn muốn chụp một tấm ảnh cánh cửa nhà của cư dân Trần Tú mà không làm phiền ai.",
  start: "start",
  nodes: {
    start: {
      npc: {
        zh: "你好，你想拍这扇门吗？",
        vi: "Chào bạn, bạn muốn chụp ảnh cánh cửa này phải không?",
      },
      promptVi:
        "Bạn nói thế nào để xin phép chụp ảnh cánh cửa mà không xin vào nhà?",
      choices: [
        {
          id: "ask",
          zh: "请问，我可以在外面拍一张这扇门的照片吗？",
          vi: "Xin hỏi, tôi có thể đứng bên ngoài chụp một tấm ảnh cánh cửa này không ạ?",
          feedbackVi:
            "Bạn đã xin phép rõ ràng và nói mình sẽ đứng bên ngoài. 张 được dùng để đếm ảnh.",
          next: "options",
        },
        {
          id: "enter",
          zh: "请问，我可以进您的院子看看吗？",
          vi: "Xin hỏi, tôi có thể vào sân nhà anh/chị xem một chút không ạ?",
          feedbackVi:
            "Câu này xin vào sân nhà. Bạn chỉ cần xin phép chụp ảnh cánh cửa từ bên ngoài.",
          next: "retry",
        },
      ],
    },
    options: {
      npc: {
        zh: "你可以拍这扇门，但请不要拍到院子里的人。",
        vi: "Bạn có thể chụp cánh cửa này, nhưng xin đừng chụp những người ở trong sân.",
      },
      promptVi:
        "Bạn sẽ xác nhận rằng mình chỉ chụp cánh cửa hay quyết định cất máy ảnh?",
      choices: [
        {
          id: "photo",
          zh: "我只拍这扇门，不拍院子里的人。谢谢您。",
          vi: "Tôi chỉ chụp cánh cửa này và không chụp những người trong sân. Tôi cảm ơn anh/chị.",
          feedbackVi:
            "Bạn đã xác nhận rõ phạm vi được đồng ý: chỉ chụp cánh cửa.",
          next: "photo",
        },
        {
          id: "skip",
          zh: "我不拍了，谢谢您告诉我。",
          vi: "Tôi không chụp nữa. Tôi cảm ơn anh/chị đã nói cho tôi biết.",
          feedbackVi: "Bạn cũng có thể không chụp và cảm ơn người đã trả lời.",
          next: "skip",
        },
      ],
    },
    retry: {
      npc: {
        zh: "这是我家的院子，请你在外面等一下。",
        vi: "Đây là sân nhà tôi. Bạn vui lòng đợi ở bên ngoài một chút.",
      },
      outcome: "retry",
      titleVi: "Bạn cần xin phép chụp ảnh từ bên ngoài",
      summaryVi:
        "Bạn không cần vào sân. Bạn hãy thử lại và hỏi xem mình có thể chụp ảnh cánh cửa từ bên ngoài không.",
    },
    photo: {
      npc: {
        zh: "谢谢你，你可以站在这里给这扇门拍照。",
        vi: "Cảm ơn bạn. Bạn có thể đứng ở đây để chụp ảnh cánh cửa.",
      },
      outcome: "complete",
      titleVi: "Bạn đã xin phép chụp ảnh cánh cửa",
      summaryVi:
        "Bạn được phép chụp cánh cửa từ bên ngoài, không chụp những người ở trong sân.",
    },
    skip: {
      npc: {
        zh: "不客气，祝你玩得开心！",
        vi: "Không có gì. Chúc bạn đi chơi vui vẻ!",
      },
      outcome: "complete",
      titleVi: "Bạn đã chọn không chụp ảnh",
      summaryVi:
        "Bạn đã cảm ơn cư dân và có thể tiếp tục chuyến đi mà không chụp ảnh.",
    },
  },
} as const satisfies Conversation;

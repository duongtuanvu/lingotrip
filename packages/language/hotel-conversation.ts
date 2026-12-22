import type { Conversation } from "./conversation.ts";

/** The reservation and check-in are fictional and no real documents are requested. */
export const hotelConversation = {
  id: "hotel-check-in-v1",
  title: "Nhận phòng tại khách sạn",
  contextVi:
    "Bạn đã đặt một phòng và vừa đến khách sạn. Bạn đang đứng trước quầy lễ tân để làm thủ tục nhận phòng.",
  start: "greeting",
  nodes: {
    greeting: {
      npc: {
        zh: "您好，您有预订吗？",
        pinyin: "Nín hǎo, nín yǒu yùdìng ma?",
        vi: "Xin chào, quý khách đã đặt phòng trước chưa ạ?",
      },
      promptVi: "Bạn sẽ nói thế nào để lễ tân biết bạn đã đặt một phòng?",
      choices: [
        {
          id: "reserved",
          zh: "您好，我预订了一间房。",
          pinyin: "Nín hǎo, wǒ yùdìng le yì jiān fáng.",
          vi: "Xin chào, tôi đã đặt một phòng.",
          feedbackVi:
            "Bạn đã nói rõ mình có phòng đặt trước. Trong 一间房, 间 là lượng từ dùng để đếm phòng.",
          next: "confirm-reservation",
        },
        {
          id: "checkout",
          zh: "您好，我想办理退房手续。",
          pinyin: "Nín hǎo, wǒ xiǎng bànlǐ tuìfáng shǒuxù.",
          vi: "Xin chào, tôi muốn làm thủ tục trả phòng.",
          feedbackVi:
            "Bạn đang xin trả phòng. 退房 nghĩa là trả phòng, còn 入住 nghĩa là nhận phòng hoặc vào ở.",
          next: "wrong-service",
        },
      ],
    },
    "confirm-reservation": {
      npc: {
        zh: "请问，您有预订确认邮件吗？",
        pinyin: "Qǐngwèn, nín yǒu yùdìng quèrèn yóujiàn ma?",
        vi: "Xin hỏi, quý khách có email xác nhận đặt phòng không ạ?",
      },
      promptVi:
        "Bạn có thể đưa email xác nhận hoặc nhờ lễ tân tìm thông tin đặt phòng theo tên. Bạn muốn làm cách nào?",
      choices: [
        {
          id: "by-name",
          zh: "您可以用我的姓名查一下预订吗？",
          pinyin: "Nín kěyǐ yòng wǒ de xìngmíng chá yíxià yùdìng ma?",
          vi: "Anh/chị có thể tra thông tin đặt phòng theo tên của tôi được không ạ?",
          feedbackVi:
            "Bạn đã nêu cách lễ tân có thể giúp mình. Cụm 我的姓名 nghĩa là họ và tên của tôi.",
          next: "name",
        },
        {
          id: "by-email",
          zh: "这是我的预订确认邮件，请您看一下。",
          pinyin: "Zhè shì wǒ de yùdìng quèrèn yóujiàn, qǐng nín kàn yíxià.",
          vi: "Đây là email xác nhận đặt phòng của tôi. Anh/chị xem giúp tôi với ạ.",
          feedbackVi:
            "Bạn đã đưa đúng thông tin lễ tân hỏi. Cụm 预订确认邮件 nghĩa là email xác nhận đặt trước.",
          next: "email",
        },
      ],
    },
    "wrong-service": {
      npc: {
        zh: "您是想办理入住，还是想办理退房？",
        pinyin: "Nín shì xiǎng bànlǐ rùzhù, háishi xiǎng bànlǐ tuìfáng?",
        vi: "Quý khách muốn làm thủ tục nhận phòng hay trả phòng ạ?",
      },
      outcome: "retry",
      titleVi: "Bạn cần nói mình đến nhận phòng",
      summaryVi:
        "Lễ tân chưa biết bạn muốn nhận phòng. Bạn hãy thử lại và nói rằng mình đã đặt một phòng.",
    },
    name: {
      npc: {
        zh: "好的，请您告诉我预订人的姓名。",
        pinyin: "Hǎo de, qǐng nín gàosu wǒ yùdìng rén de xìngmíng.",
        vi: "Vâng, quý khách vui lòng cho tôi biết họ và tên của người đặt phòng.",
      },
      outcome: "complete",
      titleVi: "Bạn đã nhờ lễ tân tìm phòng theo tên",
      summaryVi:
        "Lễ tân có thể tìm thông tin đặt phòng theo họ và tên của người đã đặt phòng.",
    },
    email: {
      npc: {
        zh: "谢谢，您可以在这里办理入住手续。",
        pinyin: "Xièxie, nín kěyǐ zài zhèlǐ bànlǐ rùzhù shǒuxù.",
        vi: "Cảm ơn quý khách. Quý khách có thể làm thủ tục nhận phòng tại đây.",
      },
      outcome: "complete",
      titleVi: "Bạn đã đưa lễ tân email xác nhận",
      summaryVi:
        "Lễ tân đã biết thông tin đặt phòng. Bạn có thể tiếp tục làm thủ tục nhận phòng tại quầy.",
    },
  },
} as const satisfies Conversation;

/** Authored Mandarin dialogue for an employee, not the player's own room. */
export const hotelCheckoutWork = {
  clarify: {
    speaker: "Khách",
    zh: "我马上要走了。",
    pinyin: "Wǒ mǎshàng yào zǒu le.",
    vi: "Tôi sắp đi rồi.",
    prompt: "Khách chưa nói rõ có muốn trả phòng không. Bạn sẽ hỏi thế nào?",
    correct: {
      zh: "请问，您是要退房，还是只是出去一会儿？",
      pinyin: "Qǐngwèn, nín shì yào tuìfáng, háishi zhǐshì chūqu yíhuìr?",
      vi: "Xin hỏi, quý khách muốn trả phòng hay chỉ ra ngoài một lát ạ?",
    },
    alternative: {
      zh: "好的，我现在就给您办理退房。",
      pinyin: "Hǎo de, wǒ xiànzài jiù gěi nín bànlǐ tuìfáng.",
      vi: "Vâng, tôi sẽ làm thủ tục trả phòng cho quý khách ngay.",
    },
    recovery:
      "Câu 我马上要走了 chỉ nói khách sắp đi. Hãy hỏi khách muốn trả phòng hay chỉ ra ngoài trước khi làm thủ tục.",
  },
  "request-card": {
    speaker: "Khách",
    zh: "我要退房。房卡要给您吗？",
    pinyin: "Wǒ yào tuìfáng. Fángkǎ yào gěi nín ma?",
    vi: "Tôi muốn trả phòng. Tôi có cần đưa thẻ phòng cho bạn không?",
    prompt:
      "Khách đã xác nhận muốn trả phòng. Hãy hướng dẫn khách trả lại thẻ phòng.",
    correct: {
      zh: "是的，麻烦您把房卡交给我。谢谢！",
      pinyin: "Shì de, máfan nín bǎ fángkǎ jiāo gěi wǒ. Xièxie!",
      vi: "Vâng, phiền quý khách đưa lại thẻ phòng cho tôi. Xin cảm ơn!",
    },
    alternative: {
      zh: "不用了，请您把房卡带走。",
      pinyin: "Bú yòng le, qǐng nín bǎ fángkǎ dàizǒu.",
      vi: "Không cần đâu ạ, quý khách cứ mang thẻ phòng đi.",
    },
    recovery:
      "房卡 là thẻ phòng. Trong tình huống này, bạn cần nhận lại thẻ; dùng 麻烦您 để nhờ khách một cách lịch sự.",
  },
} as const;

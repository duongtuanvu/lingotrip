/**
 * Optional in-game dialogue. The sender has no defined relationship, name,
 * or connection to any real-world account or contacts.
 */
export const lifeHomeCheckinCopy = {
  settling: {
    prompt: {
      zh: "搬进新住处以后，你还习惯吗？",
      pinyin: "Bān jìn xīn zhùchù yǐhòu, nǐ hái xíguàn ma?",
      vi: "Sau khi chuyển đến chỗ ở mới, bạn đã quen chưa?",
    },
    replies: [
      {
        id: "settled-in",
        zh: "我已经慢慢习惯了，谢谢你关心。",
        pinyin: "Wǒ yǐjīng mànmàn xíguàn le, xièxie nǐ guānxīn.",
        vi: "Tôi đã dần quen với chỗ ở mới. Cảm ơn bạn đã hỏi thăm.",
        acknowledgment: {
          zh: "那就好。你有空可以到附近走走。",
          pinyin: "Nà jiù hǎo. Nǐ yǒu kòng kěyǐ dào fùjìn zǒuzou.",
          vi: "Vậy thì tốt rồi. Khi rảnh, bạn có thể đi dạo quanh khu nhà.",
        },
      },
      {
        id: "taking-time",
        zh: "我还在适应，想慢慢来。",
        pinyin: "Wǒ hái zài shìyìng, xiǎng mànmàn lái.",
        vi: "Tôi vẫn đang làm quen với chỗ ở mới. Tôi muốn từ từ thích nghi.",
        acknowledgment: {
          zh: "没关系，按自己的节奏来就好。",
          pinyin: "Méi guānxi, àn zìjǐ de jiézòu lái jiù hǎo.",
          vi: "Không sao cả. Bạn cứ làm quen theo nhịp của mình là được.",
        },
      },
    ],
  },
  practice: {
    prompt: {
      zh: "你现在想练习一句日常用语吗？",
      pinyin: "Nǐ xiànzài xiǎng liànxí yí jù rìcháng yòngyǔ ma?",
      vi: "Bạn có muốn luyện một câu giao tiếp hằng ngày ngay bây giờ không?",
    },
    replies: [
      {
        id: "practice-now",
        zh: "好，我想练习怎么问附近有没有超市。",
        pinyin: "Hǎo, wǒ xiǎng liànxí zěnme wèn fùjìn yǒu méiyǒu chāoshì.",
        vi: "Được, tôi muốn luyện cách hỏi xem gần đây có siêu thị không.",
        acknowledgment: {
          zh: "你可以问：“请问，这附近有超市吗？”",
          pinyin: "Nǐ kěyǐ wèn: “Qǐngwèn, zhè fùjìn yǒu chāoshì ma?”",
          vi: "Bạn có thể hỏi: “Cho tôi hỏi, gần đây có siêu thị không ạ?”",
        },
      },
      {
        id: "practice-later",
        zh: "谢谢，我想改天再练习。",
        pinyin: "Xièxie, wǒ xiǎng gǎitiān zài liànxí.",
        vi: "Cảm ơn bạn. Tôi muốn để hôm khác luyện tập.",
        acknowledgment: {
          zh: "没问题。等你想练的时候再来。",
          pinyin: "Méi wèntí. Děng nǐ xiǎng liàn de shíhou zài lái.",
          vi: "Không sao cả. Khi nào muốn luyện, bạn có thể quay lại.",
        },
      },
    ],
  },
} as const;

export type LifeHomeCheckinTopic = keyof typeof lifeHomeCheckinCopy;
export type LifeHomeCheckinReplyId =
  (typeof lifeHomeCheckinCopy)[LifeHomeCheckinTopic]["replies"][number]["id"];

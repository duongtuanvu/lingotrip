export const marketUrgentReading = {
  id: "life-market-urgent-label",
  zh: "现在还要寄一个包裹。请核对标签：这个包裹要贴蓝色标签，不要贴黄色标签。",
  pinyin:
    "Xiànzài hái yào jì yí ge bāoguǒ. Qǐng héduì biāoqiān: Zhè ge bāoguǒ yào tiē lánsè biāoqiān, bú yào tiē huángsè biāoqiān.",
  vi: "Bây giờ còn một kiện hàng cần gửi. Bạn hãy đối chiếu nhãn: kiện hàng này cần dán nhãn màu xanh dương, không dán nhãn màu vàng.",
  options: [
    { id: "blue", vi: "Dán nhãn màu xanh dương lên một kiện hàng." },
    { id: "yellow", vi: "Dán nhãn màu vàng lên một kiện hàng." },
  ],
  correct: "blue",
  wrong:
    "“蓝色” là màu xanh dương, còn “黄色” là màu vàng. Tôn Mỹ yêu cầu dùng nhãn màu xanh dương cho kiện hàng này.",
} as const;

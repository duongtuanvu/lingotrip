/** Preview offers for an eventual v2 quote, not legacy v1 receipt terms.
 * All prices are authored simulation prices in fen, not real Beijing prices.
 */
export const lifeFoodMarketAdditions = Object.freeze({
  tomato: Object.freeze({
    item: "tomato",
    seller: "sun",
    merchant: "npc:market:sun",
    shelf: "vegetable-crate",
    vocabulary: "dining-tomato",
    noun: "cà chua",
    unit: "quả",
    unitFen: 150,
    gramsPerUnit: 130,
    weightPolicy: "simulated-piece",
  }),
  rice: Object.freeze({
    item: "rice",
    seller: "sun",
    merchant: "npc:market:sun",
    shelf: "dry-goods",
    vocabulary: "daily-uncooked-rice",
    noun: "gạo",
    unit: "100 g",
    unitFen: 80,
    gramsPerUnit: 100,
    weightPolicy: "fixed-gram-increment",
  }),
} as const);

export const lifeFoodMarketAdditionCopy = Object.freeze({
  tomato: Object.freeze({
    zh: "西红柿",
    pinyin: "xīhóngshì",
    vi: "quả cà chua",
    measure: Object.freeze({ zh: "个", pinyin: "gè", vi: "quả" }),
    quantityLabel: "Số quả cà chua",
    choose: "Bạn hãy đến sạp rau củ và chọn số quả cà chua muốn mua.",
    weigh:
      "Bạn hãy đặt cà chua lên cân. Tiền mua cà chua vẫn tính theo số quả.",
    example: Object.freeze({
      zh: "请给我两个西红柿。",
      pinyin: "Qǐng gěi wǒ liǎng gè xīhóngshì.",
      vi: "Phiền bà lấy giúp tôi hai quả cà chua.",
    }),
  }),
  rice: Object.freeze({
    zh: "大米",
    pinyin: "dàmǐ",
    vi: "gạo",
    measure: Object.freeze({ zh: "克", pinyin: "kè", vi: "gam" }),
    quantityLabel: "Khối lượng gạo (mỗi bước 100 g)",
    choose: "Bạn hãy đến sạp đồ khô và chọn khối lượng gạo muốn mua.",
    weigh: "Bạn hãy cân gạo để kiểm tra khối lượng đã chọn trước khi đóng gói.",
    example: Object.freeze({
      zh: "请给我称三百克大米。",
      pinyin: "Qǐng gěi wǒ chēng sānbǎi kè dàmǐ.",
      vi: "Phiền bà cân giúp tôi ba trăm gam gạo.",
    }),
  }),
} as const);

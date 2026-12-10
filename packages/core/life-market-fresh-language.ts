// Authored preview language; this does not change the shared vocabulary bank.
export const lifeMarketFreshLanguage = Object.freeze({
  "market-egg-tray": Object.freeze({
    item: "egg",
    hanzi: "鸡蛋",
    pinyin: "jīdàn",
    vietnamese: "trứng gà",
    classifier: "个",
    classifierPinyin: "ge",
    unit: "quả",
    quantityLabel: "Số quả trứng gà",
    instruction: "Bạn hãy chọn số quả trứng gà muốn mua từ khay.",
    example: Object.freeze({
      hanzi: "我想买两个鸡蛋。",
      pinyin: "Wǒ xiǎng mǎi liǎng ge jīdàn.",
      vietnamese: "Tôi muốn mua hai quả trứng gà.",
    }),
  }),
  "market-meat-case": Object.freeze({
    item: "chicken-pack",
    hanzi: "鸡肉",
    pinyin: "jīròu",
    vietnamese: "thịt gà",
    classifier: "盒",
    classifierPinyin: "hé",
    unit: "khay",
    quantityLabel: "Số khay thịt gà",
    instruction: "Bạn hãy chọn số khay thịt gà đóng sẵn muốn mua từ tủ mát.",
    example: Object.freeze({
      hanzi: "我想买一盒鸡肉。",
      pinyin: "Wǒ xiǎng mǎi yī hé jīròu.",
      vietnamese: "Tôi muốn mua một khay thịt gà.",
    }),
  }),
} as const);

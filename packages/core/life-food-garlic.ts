/** Authored terms for a future order version; never change the meaning of old receipts. */
export const lifeFoodGarlic = Object.freeze({
  item: "garlic",
  seller: "sun",
  merchant: "npc:market:sun",
  shelf: "aromatics",
  vocabulary: "daily-garlic",
  noun: "tỏi",
  unit: "củ",
  /** Fictional game price in fen per whole bulb. */
  unitFen: 120,
  /** Fictional sample mass; actual bulbs vary and the price is per bulb. */
  gramsPerUnit: 45,
  weightPolicy: "simulated-piece",
} as const);

export const lifeFoodGarlicCopy = Object.freeze({
  zh: "大蒜",
  pinyin: "dàsuàn",
  vi: "củ tỏi",
  measure: Object.freeze({ zh: "头", pinyin: "tóu", vi: "củ" }),
  quantityLabel: "Số củ tỏi",
  choose: "Bạn hãy đến rổ hành, gừng và tỏi, rồi chọn số củ tỏi muốn mua.",
  weigh: "Bạn hãy đặt tỏi lên cân. Tiền mua tỏi vẫn được tính theo số củ.",
  example: Object.freeze({
    zh: "我想买两头大蒜。",
    pinyin: "Wǒ xiǎng mǎi liǎng tóu dàsuàn.",
    vi: "Tôi muốn mua hai củ tỏi.",
  }),
} as const);

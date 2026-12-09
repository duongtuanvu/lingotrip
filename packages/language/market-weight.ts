export const marketWeight = {
  id: "market-correct-apple-weight",
  world: "market",
  npc: "sun",
  scale: "market-scale",
  skill: "weight-and-quantity",
  targetGrams: 500,
  initialGrams: 750,
  options: [
    {
      id: "one-kilo",
      zh: "麻烦您给我称一公斤苹果。",
      vi: "Phiền bà cân giúp tôi một ki-lô-gam táo.",
      feedback:
        "一公斤 là một ki-lô-gam, tức 1.000 gam. Bạn chỉ cần 500 gam táo.",
    },
    {
      id: "half-kilo",
      zh: "我只要半公斤苹果，麻烦您重新称一下。",
      vi: "Tôi chỉ cần nửa ki-lô-gam táo. Phiền bà cân lại giúp tôi.",
      feedback:
        "半公斤 là nửa ki-lô-gam, tức 500 gam. Tôn Mỹ đã cân lại. Bạn hãy quay lại kiểm tra số trên cân.",
    },
    {
      id: "half-jin",
      zh: "麻烦您给我称半斤苹果。",
      vi: "Phiền bà cân giúp tôi 250 gam táo.",
      feedback:
        "Ở Trung Quốc đại lục, 一斤 là 500 gam, nên 半斤 là 250 gam. Bạn cần 半公斤, tức 500 gam.",
    },
  ],
  correct: "half-kilo",
} as const;

export function interpretMarketWeight(choice: string) {
  const option = marketWeight.options.find((row) => row.id === choice);
  return option
    ? { correct: option.id === marketWeight.correct, feedback: option.feedback }
    : undefined;
}

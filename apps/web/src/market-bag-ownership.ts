export const marketBagOwnership = {
  world: "market",
  npc: "sun",
  station: "packing-station",
  owner: "npc:market:sun",
  ground: "ground:market:packing-station",
  item: "paperBag",
  correct: "market-bag-red-ribbon",
  options: [
    { id: "market-bag-blue-ribbon", label: "Túi giấy buộc dây xanh" },
    { id: "market-bag-red-ribbon", label: "Túi giấy buộc dây đỏ" },
  ],
  clue: "我的纸袋系着红丝带。",
  translation: "Túi giấy của tôi được buộc bằng dây ruy băng đỏ.",
} as const;

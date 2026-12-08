import beijing from "../../content/learning/beijing-vocabulary.json" with { type: "json" };

const seedWords = [
  {
    id: "luggage",
    zh: "行李",
    pinyin: "xíngli",
    vi: "hành lý",
    type: "Danh từ",
    topic: "Sân bay",
    level: "Cơ bản",
    example: "我的行李在这里。",
    translation: "Hành lý của tôi ở đây.",
  },
  {
    id: "passport",
    zh: "护照",
    pinyin: "hùzhào",
    vi: "hộ chiếu",
    type: "Danh từ",
    topic: "Giấy tờ",
    level: "Cơ bản",
    example: "这是我的护照。",
    translation: "Đây là hộ chiếu của tôi.",
  },
  {
    id: "metro",
    zh: "地铁",
    pinyin: "dìtiě",
    vi: "tàu điện ngầm",
    type: "Danh từ",
    topic: "Đi lại",
    level: "Cơ bản",
    example: "我们坐地铁去吧。",
    translation: "Chúng ta đi tàu điện ngầm nhé.",
  },
  {
    id: "ticket",
    zh: "车票",
    pinyin: "chēpiào",
    vi: "vé tàu hoặc xe",
    type: "Danh từ",
    topic: "Đi lại",
    level: "Cơ bản",
    example: "我想买一张车票。",
    translation: "Tôi muốn mua một vé.",
  },
  {
    id: "street",
    zh: "街道",
    pinyin: "jiēdào",
    vi: "đường phố",
    type: "Danh từ",
    topic: "Đường phố",
    level: "Cơ bản",
    example: "这条街道很安静。",
    translation: "Con phố này rất yên tĩnh.",
  },
  {
    id: "hutong",
    zh: "胡同",
    pinyin: "hútòng",
    vi: "ngõ nhỏ truyền thống (Bắc Kinh)",
    type: "Danh từ",
    topic: "Phố cổ",
    level: "Mở rộng",
    example: "我们去胡同走走。",
    translation: "Chúng ta vào ngõ đi dạo một lát nhé.",
  },
  {
    id: "hotel",
    zh: "酒店",
    pinyin: "jiǔdiàn",
    vi: "khách sạn",
    type: "Danh từ",
    topic: "Lưu trú",
    level: "Cơ bản",
    example: "酒店就在前面。",
    translation: "Khách sạn ở ngay phía trước.",
  },
  {
    id: "menu",
    zh: "菜单",
    pinyin: "càidān",
    vi: "thực đơn",
    type: "Danh từ",
    topic: "Ăn uống",
    level: "Cơ bản",
    example: "请给我看一下菜单。",
    translation: "Cho tôi xem thực đơn một chút.",
  },
  {
    id: "produce",
    zh: "蔬菜",
    pinyin: "shūcài",
    vi: "rau củ",
    type: "Danh từ",
    topic: "Chợ",
    level: "Cơ bản",
    example: "这些蔬菜很新鲜。",
    translation: "Những loại rau củ này rất tươi.",
  },
  {
    id: "beverage",
    zh: "饮料",
    pinyin: "yǐnliào",
    vi: "đồ uống",
    type: "Danh từ",
    topic: "Mua sắm",
    level: "Cơ bản",
    example: "你想喝什么饮料？",
    translation: "Bạn muốn uống đồ uống gì?",
  },
  {
    id: "park",
    zh: "公园",
    pinyin: "gōngyuán",
    vi: "công viên",
    type: "Danh từ",
    topic: "Cảnh quan",
    level: "Cơ bản",
    example: "我们在公园散步。",
    translation: "Chúng ta đi dạo trong công viên.",
  },
  {
    id: "museum",
    zh: "博物馆",
    pinyin: "bówùguǎn",
    vi: "bảo tàng",
    type: "Danh từ",
    topic: "Văn hóa",
    level: "Cơ bản",
    example: "博物馆在哪里？",
    translation: "Bảo tàng ở đâu?",
  },
] as const;
export type Word = {
  id: string;
  zh: string;
  pinyin: string;
  vi: string;
  type: string;
  topic: string;
  level: "Cơ bản" | "Mở rộng";
  example: string;
  translation: string;
};
export const vocabulary: readonly Word[] = [
  ...seedWords,
  ...beijing.map((word): Word => ({ ...word, level: "Cơ bản" })),
];
export type Entry = {
  id: string;
  seen: number;
  saved: boolean;
  reviews: number;
  mastered: boolean;
  lastSeen: number;
};
export const wordsById = new Map<string, Word>(
  vocabulary.map((word) => [word.id, word]),
);
const firstWords: Record<string, string> = {
  "pek-arrivals/bags-info": "luggage",
  "pek-arrivals/zhang": "passport",
  "dongzhimen/metro-sign": "metro",
  "dongzhimen/he": "ticket",
  "dongcheng/placard": "street",
  "hutong/yard-sign": "hutong",
  "hotel/front-desk": "hotel",
  "restaurant/menu": "menu",
  "market/produce-sign": "produce",
  "convenience/labels": "beverage",
  "beihai/lake-info": "park",
  "palace/museum-guide": "museum",
};

// Preserve the default card and saved IDs from earlier trips.
const grouped = new Map<string, string[]>(
  Object.entries(firstWords).map(([point, id]) => [point, [id]]),
);
for (const { point, id } of beijing) {
  const ids = grouped.get(point);
  if (ids) ids.push(id);
  else grouped.set(point, [id]);
}
export const wordsByPoint: ReadonlyMap<string, readonly string[]> = grouped;
export function normalizeWordSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .replace(/\s+/g, " ")
    .trim();
}

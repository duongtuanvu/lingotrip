export const lifeRainRouteReading = {
  id: "life-rain-route-card-reading",
  zh: "你能把这张路线卡还给公交车站旁边的李文吗？",
  pinyin:
    "Nǐ néng bǎ zhè zhāng lùxiàn kǎ huán gěi gōngjiāochē zhàn pángbiān de Lǐ Wén ma?",
  translation:
    "Bạn có thể trả tấm thẻ chỉ đường này cho Lý Văn đang đứng cạnh nhà chờ xe buýt không?",
  prompt: "Theo câu tiếng Trung, bạn cần trả tấm thẻ chỉ đường cho ai?",
  options: [
    { id: "li-at-shelter", text: "Lý Văn đang đứng cạnh nhà chờ xe buýt." },
    { id: "lam-at-factory", text: "Lâm đang đứng trước cửa xưởng." },
    { id: "mei-at-office", text: "Lý Mai đang đứng trong văn phòng." },
  ],
  correct: "li-at-shelter",
  explanation:
    "“还给” nghĩa là “trả lại cho”. Cụm “公交车站旁边” cho biết Lý Văn đang đứng cạnh nhà chờ xe buýt.",
} as const;

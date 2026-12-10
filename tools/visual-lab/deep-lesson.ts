// Portable Lab snapshot of two bundled curriculum cards. The Node lesson
// test compares each exact sentence/translation with the live repository
// corpus; the other cards are not shipped in this narrowly scoped Lab view.
export const cafeDeep = {
  example: {
    id: "final-travel-black-tea",
    example: "我想点一杯热红茶。",
    translation: "Tôi muốn gọi một tách hồng trà nóng.",
  },
  response: {
    id: "final-travel-green-tea",
    example: "我们想点两杯绿茶。",
    translation: "Chúng tôi muốn gọi hai tách trà xanh.",
  },
  examplePinyin: "Wǒ xiǎng diǎn yì bēi rè hóngchá.",
  responsePinyin: "Wǒmen xiǎng diǎn liǎng bēi lǜchá.",
  prompt:
    "Hai người đang ở quán cà phê và muốn gọi hai tách trà xanh. Họ nên nói câu tiếng Trung nào?",
  explanation:
    "两杯绿茶 (liǎng bēi lǜchá) nghĩa là hai tách trà xanh. 一杯热红茶 (yì bēi rè hóngchá) nghĩa là một tách hồng trà nóng.",
  source:
    "https://github.com/duongtuanvu/lingotrip/blob/main/content/learning/final-travel-phrases.json",
  reading:
    "https://dict.concised.moe.edu.tw/dictView.jsp?ID=15774&la=0&powerMode=0",
} as const;

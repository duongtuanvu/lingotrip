export const stationGuidance = {
  id: "guide-dongzhimen-station",
  world: "dongcheng",
  npc: "li",
  skill: "guide-to-station",
  requestZh: "请问，去东直门地铁站怎么走？",
  requestVi:
    "Xin hỏi, tôi phải đi lối nào để đến ga tàu điện ngầm Đông Trực Môn?",
  options: [
    {
      id: "airport",
      zh: "请坐出租车去机场。",
      vi: "Xin hãy đi taxi đến sân bay.",
      feedback: "Người hỏi muốn đến ga tàu điện ngầm, không phải sân bay.",
    },
    {
      id: "station",
      zh: "请跟我走，我们从这个出口去东直门地铁站。",
      vi: "Xin hãy đi theo tôi. Chúng ta sẽ qua lối này để đến ga tàu điện ngầm Đông Trực Môn.",
      feedback:
        "Bạn đã chỉ đúng điểm đến. Bạn hãy đi qua lối về ga Đông Trực Môn rồi gặp Hà Bình.",
    },
    {
      id: "park",
      zh: "请从这里去北海公园。",
      vi: "Xin hãy đi lối này để đến công viên Bắc Hải.",
      feedback:
        "Câu này chỉ đường đến công viên Bắc Hải, không phải ga Đông Trực Môn.",
    },
  ],
  correct: "station",
} as const;

export function interpretStationGuidance(choice: string) {
  const option = stationGuidance.options.find((row) => row.id === choice);
  return option
    ? {
        correct: option.id === stationGuidance.correct,
        feedback: option.feedback,
      }
    : undefined;
}

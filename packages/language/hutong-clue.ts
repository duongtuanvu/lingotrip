export const hutongClue = {
  id: "hutong-doorbell-message",
  skill: "read-directions",
  world: "hutong",
  note: "welcome-card",
  zh: "请在有门铃的门口等我。",
  prompt: "Người viết lời nhắn muốn bạn đợi ở đâu?",
  options: [
    {
      id: "garden",
      text: "Người viết muốn bạn đợi cạnh chậu cây trong sân.",
      feedback:
        "Câu tiếng Trung không nhắc đến chậu cây. 门铃 có nghĩa là chuông cửa.",
    },
    {
      id: "doorbell",
      text: "Người viết muốn bạn đợi trước cửa có chuông.",
      feedback:
        "门铃 có nghĩa là chuông cửa, còn 门口 chỉ lối vào. Bạn hãy tìm bảng số nhà có chuông cửa.",
    },
    {
      id: "room",
      text: "Người viết muốn bạn đợi trong phòng ngủ.",
      feedback:
        "Câu tiếng Trung nói về lối vào có chuông cửa, không phải phòng ngủ.",
    },
  ],
  correct: "doorbell",
} as const;

export function interpretHutongClue(choice: string) {
  const option = hutongClue.options.find((row) => row.id === choice);
  return option
    ? { correct: option.id === hutongClue.correct, feedback: option.feedback }
    : undefined;
}

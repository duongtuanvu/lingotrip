import shelfLabels from "../../content/language/pilots/market-shelf-labels.learner-copy.json" with { type: "json" };

const labels = shelfLabels.filter(
  ({ id }) => id === "daily-salt" || id === "daily-sugar",
);
export const marketParcelQuestion = {
  id: "market-salt-label",
  prompt:
    "Tôn Mỹ muốn gửi một túi muối. Bạn hãy chọn nhãn tiếng Trung cho túi muối.",
  options: labels.map(({ id, zh }) => ({ id, zh })),
  correct: "daily-salt",
  wrongFeedback: "白糖 là đường trắng. Bạn hãy chọn nhãn dùng cho muối.",
  correctFeedback:
    "盐 là muối. Túi đã được chuyển tới gần bàn đóng gói; bạn hãy tới đó để bàn giao.",
  done: "Tôn Mỹ đã nhận túi có nhãn muối đúng. Bạn đã bàn giao xong.",
} as const;

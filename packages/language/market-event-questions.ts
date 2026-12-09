import { marketParcelQuestion } from "./market-parcel-label.ts";

export type MarketEventQuestion = Readonly<{
  id: string;
  prompt: string;
  options: readonly Readonly<{ id: string; zh: string }>[];
  correct: string;
  wrongFeedback: string;
  correctFeedback: string;
}>;

export const marketEventQuestions: ReadonlyMap<string, MarketEventQuestion> =
  new Map(
    [
      marketParcelQuestion,
      {
        id: "market-polite-taste",
        prompt:
          "Tôn Mỹ mời bạn thử trái cây. Bạn sẽ nói gì để nhận lời và cảm ơn bà?",
        options: [
          { id: "accept", zh: "好啊，谢谢您！" },
          { id: "ask-price", zh: "请问，一共多少钱？" },
        ],
        correct: "accept",
        wrongFeedback:
          "Câu này hỏi tổng giá. Bạn hãy chọn câu nhận lời mời và cảm ơn.",
        correctFeedback:
          "好啊 là lời đồng ý thân thiện, còn 谢谢您 là cách cảm ơn lịch sự.",
      },
      {
        id: "market-half-kilo-carrots",
        prompt:
          "Phiếu đặt ghi 500 gam cà rốt. Bạn sẽ nhờ người bán cân lại bằng câu nào?",
        options: [
          { id: "full-kilo", zh: "麻烦您称一公斤胡萝卜。" },
          { id: "half-kilo", zh: "麻烦您重新称半公斤胡萝卜。" },
        ],
        correct: "half-kilo",
        wrongFeedback: "一公斤 là 1.000 gam. Phiếu đặt chỉ cần 500 gam cà rốt.",
        correctFeedback:
          "半公斤 là 500 gam. Bạn hãy xác nhận số mới tại cân ở quầy tính tiền.",
      },
      {
        id: "market-orange-total",
        prompt: "Mỗi quả cam giá 6 tệ. Hai quả cam có tổng giá bao nhiêu?",
        options: [
          { id: "twelve", zh: "一共十二块钱。" },
          { id: "twenty", zh: "一共二十块钱。" },
          { id: "six", zh: "一共六块钱。" },
        ],
        correct: "twelve",
        wrongFeedback:
          "Hai quả cam có giá 2 × 6 = 12 tệ. 十二 là mười hai, còn 二十 là hai mươi.",
        correctFeedback: "一共十二块钱 có nghĩa là tổng cộng 12 tệ.",
      },
    ].map((question) => [question.id, question]),
  );

/** Local Learn-by-doing scenarios. Steps do not change inventory, quests or payments. */
export const streetMapActions = [
  {
    world: "dongcheng",
    entity: "post-box",
    object: "Hộp thư trên phố",
    label: "Tập gửi một lá thư",
    steps: [
      {
        label: "Kiểm tra phong bì",
        result:
          "Bạn kiểm tra địa chỉ người nhận và xem phong bì đã dán tem chưa.",
      },
      {
        label: "Bỏ phong bì vào khe nhận thư",
        result:
          "Bạn đưa một phong bì vào khe nhận thư. Đây là lá thư mô phỏng, không được gửi ra ngoài trò chơi.",
      },
    ],
  },
  {
    world: "hutong",
    entity: "garden-pot",
    object: "Chậu cây sân nhà",
    label: "Tập chăm sóc cây trong sân",
    steps: [
      {
        label: "Kiểm tra độ ẩm của đất",
        result: "Bạn chạm vào mặt đất trong chậu và thấy đất hơi khô.",
      },
      {
        label: "Tưới một ít nước quanh gốc",
        result:
          "Bạn tưới một ít nước quanh gốc cây cho đến khi mặt đất vừa đủ ẩm.",
      },
    ],
  },
  {
    world: "convenience",
    entity: "receipt-holder",
    object: "Khay hóa đơn",
    label: "Tập kiểm tra hóa đơn",
    steps: [
      {
        label: "Lấy hóa đơn mẫu từ khay",
        result: "Bạn lấy một hóa đơn mẫu cho một chai nước và một gói bánh.",
      },
      {
        label: "Đối chiếu số lượng trên hóa đơn",
        result:
          "Bạn thấy hóa đơn ghi đúng một chai nước và một gói bánh. Không có giao dịch thanh toán nào được thực hiện.",
      },
    ],
  },
  {
    world: "market",
    entity: "market-scale",
    object: "Cân ở quầy tính tiền",
    label: "Tập cân táo ở chợ",
    steps: [
      {
        label: "Đặt khay rỗng và bấm nút về 0",
        result:
          "Bạn đặt một khay rỗng lên cân và bấm nút về 0, để cân không tính khối lượng của khay.",
      },
      {
        label: "Đặt hai quả táo lên khay",
        result:
          "Bạn đặt hai quả táo lên khay. Trong bài mô phỏng này, cân hiển thị 420 gam, không tính khối lượng của khay.",
      },
    ],
  },
];

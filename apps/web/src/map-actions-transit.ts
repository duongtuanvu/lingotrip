export const transitMapActions = [
  {
    world: "pek-arrivals",
    entity: "flight-status",
    object: "Bảng giờ và trạng thái chuyến bay",
    label: "Xem giờ bay (mô phỏng)",
    steps: [
      {
        label: "Chọn chuyến bay mẫu",
        result: "Giờ cất cánh dự kiến của chuyến bay mẫu là 9 giờ sáng.",
      },
      {
        label: "Xem trạng thái mới nhất",
        result:
          "Bảng báo chuyến bay bị trễ 1 giờ (延误). Giờ cất cánh mới là 10 giờ sáng.",
      },
    ],
  },
  {
    world: "dongzhimen",
    entity: "ticket-machine",
    object: "Máy bán vé",
    label: "Mua vé tàu (mô phỏng)",
    steps: [
      {
        label: "Chọn 1 vé khứ hồi",
        result:
          "Máy đã chọn 1 vé khứ hồi (往返车票) cho cả lượt đi và lượt về.",
      },
      {
        label: "Nhận vé từ khe trả vé",
        result: "Máy đã in 1 vé minh họa. Bạn không mất tiền khi thực hành.",
      },
    ],
  },
  {
    world: "dongzhimen-train-vestibule",
    entity: "station-train-transfer",
    object: "Bảng chỉ dẫn chuyển tuyến",
    label: "Tìm lối chuyển tuyến (mô phỏng)",
    steps: [
      {
        label: "Xem sơ đồ trong toa",
        result:
          "Bảng đánh dấu sân ga là nơi bắt đầu tìm lối chuyển tuyến (换乘).",
      },
      {
        label: "Xem chỉ dẫn khi xuống tàu",
        result:
          "Bạn hãy quay lại sân ga rồi đi theo biển chỉ dẫn chuyển tuyến.",
      },
    ],
  },
  {
    world: "london-tube",
    entity: "ticket-kiosk",
    object: "Máy bán vé",
    label: "Lấy vé một chiều (mô phỏng)",
    steps: [
      {
        label: "Chọn 1 vé một chiều",
        result: "Máy hiển thị “Single ticket”, tức là vé chỉ dùng cho lượt đi.",
      },
      {
        label: "Nhận vé từ khe trả vé",
        result:
          "Bạn đã nhận 1 vé minh họa. Máy không thực hiện thanh toán thật.",
      },
    ],
  },
];

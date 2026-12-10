export const publicMapActions = [
  {
    world: "beihai",
    entity: "leisure-bench",
    object: "Ghế dài công viên",
    label: "Nghỉ chân bên hồ",
    steps: [
      {
        label: "Chọn chỗ trống trên ghế",
        result:
          "Trong lượt thử, bạn chọn một chỗ trống trên ghế dài bên hồ và để phần ghế còn lại cho người khác.",
      },
      {
        label: "Ngắm mặt hồ rồi đứng dậy",
        result:
          "Bạn ngắm mặt hồ một lát, sau đó đứng dậy để tiếp tục đi dạo quanh công viên.",
      },
    ],
  },
  {
    world: "palace",
    entity: "display-cabinet",
    object: "Tủ kính trưng bày",
    label: "Quan sát hiện vật",
    steps: [
      {
        label: "Quan sát chiếc bình qua kính",
        result:
          "Bạn nhìn thấy thân tròn và cổ hẹp của chiếc bình, nhưng không cần mở cửa tủ kính.",
      },
      {
        label: "Đọc bảng chú thích cạnh tủ",
        result:
          "Bảng chú thích của mô hình cho biết đây là một chiếc bình gốm có lớp men màu xanh.",
      },
    ],
  },
  {
    world: "courtyard",
    entity: "day-calendar",
    object: "Lịch trong sân",
    label: "Xem lịch hẹn",
    steps: [
      {
        label: "Xem ô hôm nay",
        result: "Trên tờ lịch mẫu, ô được tô đậm đánh dấu ngày hôm nay.",
      },
      {
        label: "Xem ô ngày mai",
        result:
          "Bạn tìm ô liền sau ngày hôm nay và chọn ngày mai để hẹn gặp bạn ở sân.",
      },
    ],
  },
  {
    world: "station",
    entity: "departure-clock",
    object: "Đồng hồ nhà ga",
    label: "Đối chiếu giờ tàu mẫu",
    steps: [
      {
        label: "Đọc giờ trên mặt đồng hồ",
        result:
          "Kim phút chỉ số 12 và kim giờ chỉ số 9. Đồng hồ mẫu đang chỉ 9 giờ sáng.",
      },
      {
        label: "So giờ hiện tại với giờ tàu",
        result:
          "Vé mẫu ghi tàu khởi hành lúc 9 giờ 20 phút. Từ 9 giờ sáng đến lúc tàu chạy còn 20 phút.",
      },
    ],
  },
] as const;

/** Discrete practice-only actions; no inventory, money or meal state changes. */
export const hospitalityMapActions = [
  {
    world: "hotel",
    entity: "linen-cart",
    object: "Xe đẩy đồ vải",
    label: "Chuẩn bị khăn sạch",
    steps: [
      {
        label: "Chọn một chiếc khăn tắm",
        result: "Bạn chọn một chiếc khăn tắm sạch ở ngăn trên của xe đẩy.",
      },
      {
        label: "Gấp và đặt khăn lên khay",
        result:
          "Bạn gấp gọn chiếc khăn tắm rồi đặt khăn lên khay để chuẩn bị mang tới phòng khách.",
      },
    ],
  },
  {
    world: "hotel-guest-room",
    entity: "guest-room-wardrobe",
    object: "Tủ quần áo",
    label: "Cất áo khoác vào tủ",
    steps: [
      {
        label: "Mở cánh tủ",
        result: "Bạn mở cánh tủ và thấy một chiếc móc áo còn trống.",
      },
      {
        label: "Treo áo khoác rồi đóng tủ",
        result: "Bạn treo chiếc áo khoác lên móc rồi đóng cánh tủ lại.",
      },
    ],
  },
  {
    world: "restaurant",
    entity: "tea-cart",
    object: "Xe đẩy trà",
    label: "Rót trà nóng",
    steps: [
      {
        label: "Đặt một tách trà lên đĩa",
        result: "Bạn đặt một chiếc tách rỗng lên đĩa lót cạnh ấm trà.",
      },
      {
        label: "Rót trà từ ấm vào tách",
        result:
          "Bạn rót trà vào tách. Bạn có thể đợi trà nguội bớt trước khi uống.",
      },
    ],
  },
  {
    world: "london-cafe",
    entity: "takeaway-cups",
    object: "Quầy cốc mang đi",
    label: "Chuẩn bị cốc mang đi",
    steps: [
      {
        label: "Chọn một chiếc cốc giấy",
        result: "Bạn lấy một chiếc cốc giấy từ quầy và đặt cốc lên khay.",
      },
      {
        label: "Chọn nắp vừa miệng cốc",
        result:
          "Bạn chọn một chiếc nắp vừa miệng cốc và đặt nắp cạnh cốc để dùng sau khi rót đồ uống.",
      },
    ],
  },
] as const;

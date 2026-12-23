/** Authored Vietnamese UI hints. These are not target-language lessons. */
const objectHints: Readonly<Record<string, string>> = {
  "hotel-guest-room/guest-room-bed":
    "Đây là chiếc giường để khách nghỉ ngơi sau một ngày đi tham quan.",
  "hotel-guest-room/guest-room-wardrobe":
    "Bạn có thể treo áo khoác hoặc cất quần áo trong chiếc tủ này.",
  "hotel-guest-room/guest-room-window":
    "Bạn có thể nhìn ra ngoài qua cửa sổ của phòng nghỉ.",
  "hotel-guest-room/guest-room-desk":
    "Bạn có thể viết bưu thiếp trên chiếc bàn viết cạnh tường.",
  "hotel-guest-room/guest-room-chair":
    "Chiếc ghế cạnh bàn viết là chỗ để khách ngồi khi viết.",
  "hotel-guest-room/guest-room-lamp":
    "Chiếc đèn bàn giúp bạn đọc sách khi phòng thiếu ánh sáng.",
  "hotel-guest-room/guest-room-curtains":
    "Bạn có thể kéo rèm cửa sổ để bớt ánh sáng vào phòng.",
  "hotel-guest-room/guest-room-air-conditioner":
    "Máy điều hòa giúp bạn điều chỉnh nhiệt độ trong phòng nghỉ.",
  "hotel-guest-room/guest-room-vanity":
    "Bàn đặt chậu rửa là nơi khách có thể rửa tay và rửa mặt.",
  "hotel-guest-room/guest-room-shower":
    "Bạn có thể dùng vòi sen để tắm trong khoang này.",
  "hotel-guest-room/guest-room-toilet":
    "Bạn có thể xả nước bằng nút trên két nước của bồn cầu.",
  "dongzhimen-train-vestibule/station-train-transfer":
    "Bạn hãy quay lại sân ga và đi theo biển chỉ dẫn để đến lối chuyển tuyến.",
  "dongzhimen-train-vestibule/station-train-gate":
    "Cửa ngăn đang đóng. Bạn có thể đi ra sân ga qua cửa mà bạn vừa bước vào.",
};

export function objectHint(world: string, entity: string): string | undefined {
  return objectHints[world + "/" + entity];
}
